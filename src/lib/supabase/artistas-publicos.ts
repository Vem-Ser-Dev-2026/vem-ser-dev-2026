import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Artist } from "@/data/artists";

/**
 * Ponte entre o schema real (`public.artista_publico` + tabelas de apoio) e
 * o shape `Artist`/`ArtistSummary` que os componentes públicos (/artistas,
 * /mapa, home) já esperavam quando liam de `src/data/artists.ts` (mock).
 * Mantém esse shape de propósito -- assim os componentes de UI não precisam
 * mudar, só a origem do dado.
 *
 * Gap conhecido em relação ao mock (documentado, não é bug desta
 * implementação):
 *   - `email` fica sempre "" -- não existe e-mail público de artista no
 *     schema real (o e-mail em `public.usuario` é a credencial de login,
 *     privada). Quem consome este tipo precisa tratar e-mail vazio.
 *
 * `services` (coluna `artista.servicos`) e `portfolioImages` (tabela
 * `artista_imagem_trabalho`) foram fechados na migration 0009 -- ver
 * `supabase/migrations/0009_artista_servicos_e_portfolio.sql`.
 */

const AVAILABILITY_LABELS: Record<string, string> = {
  fins_de_semana: "Finais de semana",
  durante_semana: "Durante a semana",
  noites: "Noites",
  flexivel: "Flexível",
};

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Slug estável: `{nome-em-kebab}-{artista_id}` -- o id no final garante
 * unicidade mesmo com nomes repetidos/vazios, e permite extrair o id de
 * volta sem precisar de uma coluna `slug` própria no banco. */
function toArtistSlug(artistaId: number, nomeArtistico: string): string {
  const base = slugify(nomeArtistico);
  return base ? `${base}-${artistaId}` : `artista-${artistaId}`;
}

/** Extrai o `artista_id` do final de um slug gerado por `toArtistSlug`. */
export function parseArtistIdFromSlug(slug: string): number | null {
  const match = slug.match(/-(\d+)$/) ?? slug.match(/^artista-(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isInteger(id) ? id : null;
}

type ArtistaPublicoRow = {
  artista_id: number;
  nome_artistico: string;
  bairro_id: number | null;
  resumo: string | null;
  foto_path: string | null;
  credenciado: boolean;
  telefone_exibido: string | null;
  especialidades: string | null;
  disponibilidade: string | null;
  servicos: string | null;
  video_url: string | null;
};

type ArtistaImagemTrabalhoRow = {
  artista_id: number;
  path: string;
  ordem: number;
};

function toPublicPhotoUrl(fotoPath: string | null): string | null {
  if (!fotoPath) return null;
  const supabase = getSupabaseBrowserClient();
  return supabase.storage.from("artistas").getPublicUrl(fotoPath).data
    .publicUrl;
}

/**
 * Busca todos os artistas aprovados (`artista_publico`) e resolve bairro,
 * categorias e Instagram em consultas separadas (tabelas pequenas, listadas
 * por inteiro) em vez de embed via PostgREST -- embeds não são confiáveis
 * através de views sem FK própria, então junta tudo em memória aqui.
 */
export async function listArtistasPublicos(): Promise<Artist[]> {
  const supabase = getSupabaseBrowserClient();

  const [
    artistasRes,
    bairrosRes,
    categoriasRes,
    artistaCategoriaRes,
    redesRes,
    imagensTrabalhoRes,
  ] = await Promise.all([
    supabase
      .from("artista_publico")
      .select(
        "artista_id, nome_artistico, bairro_id, resumo, foto_path, credenciado, telefone_exibido, especialidades, disponibilidade, servicos, video_url",
      )
      .returns<ArtistaPublicoRow[]>(),
    supabase
      .from("bairro")
      .select("bairro_id, nome, latitude, longitude"),
    supabase.from("categoria").select("categoria_id, nome"),
    supabase.from("artista_categoria").select("artista_id, categoria_id"),
    supabase.from("rede_social").select("artista_id, plataforma, url"),
    supabase
      .from("artista_imagem_trabalho")
      .select("artista_id, path, ordem")
      .order("ordem", { ascending: true })
      .returns<ArtistaImagemTrabalhoRow[]>(),
  ]);

  if (artistasRes.error || !artistasRes.data) {
    console.error("Erro ao carregar artistas públicos:", artistasRes.error);
    return [];
  }

  const bairroNomePorId = new Map<number, string>(
    (bairrosRes.data ?? []).map((b) => [b.bairro_id, b.nome]),
  );
  const bairroCoordsPorId = new Map<
    number,
    { latitude: number | null; longitude: number | null }
  >(
    (bairrosRes.data ?? []).map((b) => [
      b.bairro_id,
      { latitude: b.latitude, longitude: b.longitude },
    ]),
  );
  const categoriaNomePorId = new Map<number, string>(
    (categoriasRes.data ?? []).map((c) => [c.categoria_id, c.nome]),
  );
  const categoriasPorArtista = new Map<number, string[]>();
  for (const link of artistaCategoriaRes.data ?? []) {
    const nome = categoriaNomePorId.get(link.categoria_id);
    if (!nome) continue;
    const lista = categoriasPorArtista.get(link.artista_id) ?? [];
    lista.push(nome);
    categoriasPorArtista.set(link.artista_id, lista);
  }
  const instagramPorArtista = new Map<number, string>();
  for (const rede of redesRes.data ?? []) {
    if (rede.plataforma.toLowerCase() !== "instagram") continue;
    const handle = rede.url
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/\/$/, "")
      .replace(/^@/, "");
    instagramPorArtista.set(rede.artista_id, handle);
  }
  const portfolioImagesPorArtista = new Map<number, string[]>();
  for (const imagem of imagensTrabalhoRes.data ?? []) {
    const url = toPublicPhotoUrl(imagem.path);
    if (!url) continue;
    const lista = portfolioImagesPorArtista.get(imagem.artista_id) ?? [];
    lista.push(url);
    portfolioImagesPorArtista.set(imagem.artista_id, lista);
  }

  return artistasRes.data.map((row) => {
    const image = toPublicPhotoUrl(row.foto_path);
    const categorias = categoriasPorArtista.get(row.artista_id) ?? [];
    const coords = row.bairro_id
      ? (bairroCoordsPorId.get(row.bairro_id) ?? null)
      : null;
    return {
      slug: toArtistSlug(row.artista_id, row.nome_artistico),
      name: row.nome_artistico,
      category: categorias[0] ?? "Outros",
      neighborhood: row.bairro_id
        ? (bairroNomePorId.get(row.bairro_id) ?? "Piracicaba")
        : "Piracicaba",
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      bio: row.resumo ?? "",
      bioLong: row.resumo ?? undefined,
      image,
      portfolioImages: portfolioImagesPorArtista.get(row.artista_id) ?? [],
      featuredOnHome: row.credenciado,
      email: "",
      phone: row.telefone_exibido ?? "",
      instagram: instagramPorArtista.get(row.artista_id) ?? "",
      specialties: (row.especialidades ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      services: (row.servicos ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      videoUrl: row.video_url,
      availability: row.disponibilidade
        ? (AVAILABILITY_LABELS[row.disponibilidade] ?? row.disponibilidade)
        : "",
    } satisfies Artist;
  });
}

export async function getArtistaPublicoBySlug(
  slug: string,
): Promise<Artist | null> {
  const artistaId = parseArtistIdFromSlug(slug);
  if (artistaId === null) return null;

  const artistas = await listArtistasPublicos();
  return artistas.find((artist) => artist.slug === slug) ?? null;
}

/**
 * Nomes de categoria/bairro para popular filtros e selects públicos
 * (/artistas, /mapa, /cadastro) -- ordenados por id (= ordem de seed em
 * 0003) em vez de alfabética, pra manter a mesma ordem "curada" que a lista
 * fixa antiga (`ARTIST_CATEGORIES`/`ARTIST_NEIGHBORHOODS` em
 * `src/data/filters.ts`) sempre teve. Ao contrário daquela lista, reflete
 * categoria/bairro renomeados, criados ou removidos pelo admin.
 */
export async function listCategoriaNomes(): Promise<string[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categoria")
    .select("nome")
    .order("categoria_id", { ascending: true });
  if (error || !data) {
    console.error("Erro ao carregar categorias:", error);
    return [];
  }
  return data.map((row) => row.nome as string);
}

export async function listBairroNomes(): Promise<string[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("bairro")
    .select("nome")
    .order("bairro_id", { ascending: true });
  if (error || !data) {
    console.error("Erro ao carregar bairros:", error);
    return [];
  }
  return data.map((row) => row.nome as string);
}
