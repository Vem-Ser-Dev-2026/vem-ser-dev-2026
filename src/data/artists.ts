export type Artist = {
  slug: string;
  name: string;
  category: string;
  neighborhood: string;
  /** Centroide do bairro (`bairro.latitude`/`longitude`). `null` quando o
   * bairro não tem coordenada cadastrada -- o Mapa Cultural pula o marcador
   * nesse caso (ver `src/lib/supabase/artistas-publicos.ts`). */
  latitude: number | null;
  longitude: number | null;
  /** Bio curta, usada nos cards (Home e listagem /artistas). */
  bio: string;
  /** Bio mais longa, usada no perfil individual. Cai para `bio` se ausente. */
  bioLong?: string;
  /** Caminho da foto principal. `null` = sem foto real (usa placeholder visual). */
  image: string | null;
  /** Fotos do mosaico de portfólio no perfil. Vazio = usa placeholder. */
  portfolioImages: string[];
  featuredOnHome: boolean;
  email: string;
  /** Formato de exibição "(19) 90000-0000"; dígitos são extraídos para o link do WhatsApp. */
  phone: string;
  /** Handle do Instagram sem o "@". */
  instagram: string;
  specialties: string[];
  services: string[];
  availability: string;
  /** URL de vídeo de apresentação (`artista.video_url`), opcional -- `null`/ausente = sem vídeo. Consumido por `VideoPreview`. */
  videoUrl?: string | null;
};

/**
 * Dados de artista seguros para telas que listam vários artistas de uma vez
 * (/artistas, /mapa). Sem `email`/`phone`: esses componentes são client-side
 * e só precisam deles no perfil individual (/artistas/[slug]) — mandar o
 * `Artist` completo pra lá embutiria e-mail/telefone de todo mundo no bundle
 * (RSC payload), mesmo sem a tela exibir esse dado.
 */
export type ArtistSummary = Omit<Artist, "email" | "phone">;

export function toArtistSummary(artist: Artist): ArtistSummary {
  return {
    slug: artist.slug,
    name: artist.name,
    category: artist.category,
    neighborhood: artist.neighborhood,
    latitude: artist.latitude,
    longitude: artist.longitude,
    bio: artist.bio,
    bioLong: artist.bioLong,
    image: artist.image,
    portfolioImages: artist.portfolioImages,
    featuredOnHome: artist.featuredOnHome,
    instagram: artist.instagram,
    specialties: artist.specialties,
    services: artist.services,
    availability: artist.availability,
  };
}

/**
 * REIMPLEMENT: para os artistas com foto real (`image` preenchido), a mesma
 * imagem é repetida 4x em `portfolioImages` como placeholder do mosaico de
 * portfólio no perfil — não há fotos de portfólio reais disponíveis para
 * este protótipo. Mesma intenção do Golden Master (mosaico com 4 fotos),
 * implementação diferente por limitação de dados.
 */
export const artists: Artist[] = [
  {
    slug: "marina-sol",
    name: "Marina Sol",
    category: "Música",
    neighborhood: "Centro",
    latitude: null,
    longitude: null,
    bio: "Cantora e violonista de MPB e samba, com repertório autoral sobre o rio.",
    bioLong:
      "Marina mistura MPB, samba e moda de viola em um repertório que celebra as histórias da cidade. Toca em bares, casamentos e eventos culturais, solo ou com trio.",
    image: "/images/artistas/a1-marina-sol.jpg",
    portfolioImages: [
      "/images/artistas/a1-marina-sol.jpg",
      "/images/artistas/a1-marina-sol.jpg",
      "/images/artistas/a1-marina-sol.jpg",
      "/images/artistas/a1-marina-sol.jpg",
    ],
    featuredOnHome: true,
    email: "contato@marinasol.exemplo",
    phone: "(19) 90000-0001",
    instagram: "marinasol.musica",
    specialties: ["MPB", "Samba", "Voz e violão", "Repertório autoral"],
    services: ["Shows", "Eventos", "Festas"],
    availability: "Finais de semana e noites",
  },
  {
    slug: "rafael-movimento",
    name: "Rafael Movimento",
    category: "Dança",
    neighborhood: "Paulista",
    latitude: null,
    longitude: null,
    bio: "Bailarino contemporâneo e professor de oficinas para jovens.",
    bioLong:
      "Rafael desenvolve espetáculos de dança contemporânea e oficinas de corpo e movimento para escolas e projetos sociais.",
    image: "/images/artistas/a2-rafael-movimento.jpg",
    portfolioImages: [
      "/images/artistas/a2-rafael-movimento.jpg",
      "/images/artistas/a2-rafael-movimento.jpg",
      "/images/artistas/a2-rafael-movimento.jpg",
      "/images/artistas/a2-rafael-movimento.jpg",
    ],
    featuredOnHome: true,
    email: "rafael@exemplo.com",
    phone: "(19) 90000-0002",
    instagram: "rafael.movimento",
    specialties: ["Dança contemporânea", "Coreografia", "Oficinas"],
    services: ["Apresentações", "Oficinas", "Eventos"],
    availability: "Durante a semana",
  },
  {
    slug: "lia-murais",
    name: "Lia Murais",
    category: "Artes Visuais",
    neighborhood: "Vila Rezende",
    latitude: null,
    longitude: null,
    bio: "Muralista e pintora, transforma muros em galerias a céu aberto.",
    bioLong:
      "Lia cria murais coloridos inspirados na fauna e flora do Rio Piracicaba. Atende empresas, escolas e espaços públicos.",
    image: "/images/artistas/a3-lia-murais.jpg",
    portfolioImages: [
      "/images/artistas/a3-lia-murais.jpg",
      "/images/artistas/a3-lia-murais.jpg",
      "/images/artistas/a3-lia-murais.jpg",
      "/images/artistas/a3-lia-murais.jpg",
    ],
    featuredOnHome: true,
    email: "lia@exemplo.com",
    phone: "(19) 90000-0003",
    instagram: "lia.murais",
    specialties: ["Muralismo", "Pintura", "Arte urbana"],
    services: ["Exposições", "Oficinas", "Outros"],
    availability: "Sob agendamento",
  },
  {
    slug: "cia-teatro-engenho",
    name: "Cia. Teatro do Engenho",
    category: "Teatro",
    neighborhood: "Santa Terezinha",
    latitude: null,
    longitude: null,
    bio: "Companhia de teatro de rua com espetáculos para toda a família.",
    bioLong:
      "Grupo de atores que leva o teatro de rua para praças e bairros, com montagens inspiradas no folclore caipira.",
    image: "/images/artistas/a4-cia-teatro-engenho.jpg",
    portfolioImages: [
      "/images/artistas/a4-cia-teatro-engenho.jpg",
      "/images/artistas/a4-cia-teatro-engenho.jpg",
      "/images/artistas/a4-cia-teatro-engenho.jpg",
      "/images/artistas/a4-cia-teatro-engenho.jpg",
    ],
    featuredOnHome: true,
    email: "cia@exemplo.com",
    phone: "(19) 90000-0004",
    instagram: "teatrodoengenho",
    specialties: ["Teatro de rua", "Comédia", "Contação de histórias"],
    services: ["Apresentações", "Eventos", "Oficinas"],
    availability: "Finais de semana",
  },
  {
    slug: "bia-lentes",
    name: "Bia Lentes",
    category: "Fotografia",
    neighborhood: "Nova Piracicaba",
    latitude: null,
    longitude: null,
    bio: "Fotógrafa de eventos, retratos e paisagens da cidade.",
    bioLong:
      "Bia registra eventos culturais, ensaios e a paisagem do rio ao entardecer. Também ministra cursos básicos de fotografia.",
    image: "/images/artistas/a5-bia-lentes.jpg",
    portfolioImages: [
      "/images/artistas/a5-bia-lentes.jpg",
      "/images/artistas/a5-bia-lentes.jpg",
      "/images/artistas/a5-bia-lentes.jpg",
      "/images/artistas/a5-bia-lentes.jpg",
    ],
    featuredOnHome: false,
    email: "bia@exemplo.com",
    phone: "(19) 90000-0005",
    instagram: "bia.lentes",
    specialties: ["Eventos", "Retratos", "Paisagem"],
    services: ["Eventos", "Festas", "Oficinas", "Exposições"],
    availability: "Flexível",
  },
  {
    slug: "seu-tiao-artesao",
    name: "Seu Tião Artesão",
    category: "Artesanato",
    neighborhood: "Santa Rosa",
    latitude: null,
    longitude: null,
    bio: "Artesão de palha e cerâmica, guardião de técnicas tradicionais.",
    bioLong:
      "Há décadas Seu Tião trança palha e modela cerâmica, mantendo vivas técnicas tradicionais do interior paulista.",
    image: "/images/artistas/a6-seu-tiao-artesao.jpg",
    portfolioImages: [
      "/images/artistas/a6-seu-tiao-artesao.jpg",
      "/images/artistas/a6-seu-tiao-artesao.jpg",
      "/images/artistas/a6-seu-tiao-artesao.jpg",
      "/images/artistas/a6-seu-tiao-artesao.jpg",
    ],
    featuredOnHome: false,
    email: "tiao@exemplo.com",
    phone: "(19) 90000-0006",
    instagram: "seutiao.artesao",
    specialties: ["Cestaria", "Cerâmica", "Oficinas tradicionais"],
    services: ["Exposições", "Oficinas", "Eventos"],
    availability: "Durante a semana",
  },
  {
    slug: "grupo-cururu",
    name: "Grupo Raízes do Cururu",
    category: "Cultura Popular",
    neighborhood: "Piracicamirim",
    latitude: null,
    longitude: null,
    bio: "Cantoria de cururu e viola caipira, tradição viva da região.",
    bioLong:
      "O grupo preserva o cururu, desafio cantado típico da região, com apresentações e rodas de conversa sobre a tradição.",
    image: null,
    portfolioImages: [],
    featuredOnHome: false,
    email: "raizes@exemplo.com",
    phone: "(19) 90000-0007",
    instagram: "raizesdocururu",
    specialties: ["Cururu", "Viola caipira", "Tradição oral"],
    services: ["Apresentações", "Eventos", "Shows"],
    availability: "Finais de semana",
  },
  {
    slug: "dj-mare",
    name: "DJ Maré",
    category: "DJ",
    neighborhood: "Água Branca",
    latitude: null,
    longitude: null,
    bio: "Sets que unem brasilidades e música eletrônica, para festas e eventos.",
    bioLong:
      "Sets que unem brasilidades e música eletrônica, para festas, formaturas e eventos corporativos.",
    image: null,
    portfolioImages: [],
    featuredOnHome: false,
    email: "mare@exemplo.com",
    phone: "(19) 90000-0008",
    instagram: "dj.mare",
    specialties: ["Brasilidades", "Eletrônica", "Festas"],
    services: ["Festas", "Eventos", "Shows"],
    availability: "Noites e finais de semana",
  },
];
