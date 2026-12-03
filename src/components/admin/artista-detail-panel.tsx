"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSafeHttpUrl } from "@/lib/safe-url";
import { StatusBadge } from "@/components/admin/status-badge";

type ArtistaDetail = {
  artista_id: number;
  nome_artistico: string;
  nome_civil: string;
  tipo_agente: string;
  cpf: string | null;
  cnpj: string | null;
  telefone: string | null;
  telefone_publico: boolean;
  tempo_atuacao_anos: number | null;
  resumo: string | null;
  drt: string | null;
  foto_path: string | null;
  atende_publico_infantil: boolean;
  credenciado: boolean;
  status: string;
  motivo_status: string | null;
  especialidades: string | null;
  servicos: string | null;
  portfolio_url: string | null;
  video_url: string | null;
  disponibilidade: string | null;
  bairro_id: number | null;
  bairro: { nome: string } | null;
  usuario: { email: string } | null;
};

type RedeSocial = { rede_social_id: number; plataforma: string; url: string };
type CategoriaLink = {
  categoria_id: number;
  categoria: { nome: string } | null;
};
type HistoricoItem = {
  historico_id: number;
  acao: string;
  motivo: string | null;
  criado_em: string;
  usuario: { email: string } | null;
};
type BairroOption = { bairro_id: number; nome: string };
type CategoriaOption = { categoria_id: number; nome: string };
type ImagemTrabalho = { imagem_id: number; path: string; ordem: number };

type LoadState = "loading" | "error" | "ready";

type ArtistaDetailData = {
  artista: ArtistaDetail;
  redesSociais: RedeSocial[];
  categorias: CategoriaLink[];
  historico: HistoricoItem[];
  bairrosOptions: BairroOption[];
  categoriasOptions: CategoriaOption[];
  imagensTrabalho: ImagemTrabalho[];
};

const DISPONIBILIDADE_OPTIONS: { value: string; label: string }[] = [
  { value: "fins_de_semana", label: "Finais de semana" },
  { value: "durante_semana", label: "Durante a semana" },
  { value: "noites", label: "Noites" },
  { value: "flexivel", label: "Flexível" },
];

/**
 * Busca todos os dados de um cadastro de uma vez. Função comum (não um
 * hook) para poder ser chamada tanto pelo efeito de carregamento inicial
 * quanto, depois, pelo próprio handler de aprovar/reprovar -- sem precisar
 * de `useCallback` compartilhado entre os dois (que o lint de hooks marca
 * como setState em efeito quando chamado só dentro de `useEffect`).
 */
async function fetchArtistaDetail(
  artistaId: number,
): Promise<ArtistaDetailData | null> {
  const supabase = getSupabaseBrowserClient();

  const [
    artistaRes,
    redesRes,
    categoriasRes,
    historicoRes,
    bairrosRes,
    categoriasOptionsRes,
    imagensTrabalhoRes,
  ] = await Promise.all([
    supabase
      .from("artista")
      // "usuario!artista_usuario_id_fkey" desambigua o embed: "artista"
      // tem DUAS FKs pra "usuario" (usuario_id e aprovado_por), e o
      // PostgREST recusa embed implícito quando há mais de um caminho de
      // relacionamento entre as tabelas (erro PGRST201). Achado do gate
      // de testes (Ken) -- sem isso a tela quebra contra o Supabase real.
      .select("*, bairro(nome), usuario!artista_usuario_id_fkey(email)")
      .eq("artista_id", artistaId)
      .returns<ArtistaDetail[]>()
      .maybeSingle(),
    supabase
      .from("rede_social")
      .select("rede_social_id, plataforma, url")
      .eq("artista_id", artistaId)
      .returns<RedeSocial[]>(),
    supabase
      .from("artista_categoria")
      .select("categoria_id, categoria(nome)")
      .eq("artista_id", artistaId)
      .returns<CategoriaLink[]>(),
    supabase
      .from("historico_analise")
      .select("historico_id, acao, motivo, criado_em, usuario(email)")
      .eq("artista_id", artistaId)
      .order("criado_em", { ascending: false })
      .returns<HistoricoItem[]>(),
    // Listas de referência pro form de edição (selects de bairro/categoria)
    // -- pequenas, buscadas por inteiro, mesmo padrão de
    // src/lib/supabase/artistas-publicos.ts.
    supabase
      .from("bairro")
      .select("bairro_id, nome")
      .order("nome", { ascending: true })
      .returns<BairroOption[]>(),
    supabase
      .from("categoria")
      .select("categoria_id, nome")
      .order("nome", { ascending: true })
      .returns<CategoriaOption[]>(),
    supabase
      .from("artista_imagem_trabalho")
      .select("imagem_id, path, ordem")
      .eq("artista_id", artistaId)
      .order("ordem", { ascending: true })
      .returns<ImagemTrabalho[]>(),
  ]);

  if (artistaRes.error || !artistaRes.data) {
    console.error("Erro ao carregar artista:", artistaRes.error);
    return null;
  }

  return {
    artista: artistaRes.data,
    redesSociais: redesRes.data ?? [],
    categorias: categoriasRes.data ?? [],
    historico: historicoRes.data ?? [],
    bairrosOptions: bairrosRes.data ?? [],
    categoriasOptions: categoriasOptionsRes.data ?? [],
    imagensTrabalho: imagensTrabalhoRes.data ?? [],
  };
}

/**
 * Detalhe de um cadastro de artista (VSD26-27): todos os dados que o
 * próprio artista preencheu + ação de aprovar/reprovar + histórico de
 * decisões anteriores. Cada mudança de status grava uma linha em
 * `historico_analise` -- é a mesma ação, não duas operações independentes
 * (se uma falhar, a tela avisa, mas não desfaz a outra: não há transação
 * entre duas chamadas REST separadas sem uma RPC dedicada, fora de escopo
 * aqui dado que o pior caso é só uma lacuna no histórico, não um dado
 * incorreto).
 */
export function ArtistaDetailPanel({ artistaId }: { artistaId: number }) {
  const [state, setState] = useState<LoadState>("loading");
  const [artista, setArtista] = useState<ArtistaDetail | null>(null);
  const [redesSociais, setRedesSociais] = useState<RedeSocial[]>([]);
  const [categorias, setCategorias] = useState<CategoriaLink[]>([]);
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);
  const [bairrosOptions, setBairrosOptions] = useState<BairroOption[]>([]);
  const [categoriasOptions, setCategoriasOptions] = useState<
    CategoriaOption[]
  >([]);
  const [imagensTrabalho, setImagensTrabalho] = useState<ImagemTrabalho[]>(
    [],
  );
  const [adminId, setAdminId] = useState<string | null>(null);

  const [rejecting, setRejecting] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [actionStatus, setActionStatus] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [actionWarning, setActionWarning] = useState<string | null>(null);
  const [credenciadoLoading, setCredenciadoLoading] = useState(false);

  // Modo "Editar cadastro" (VSD26 -- fecha os últimos gaps do cadastro de
  // artista): cobre resumo, telefone/telefone_publico, especialidades,
  // servicos, portfolio_url, video_url, disponibilidade, bairro e
  // categorias. Estado do form só existe enquanto `editing` é true --
  // populado a partir de `artista`/`categorias` em `startEditing`.
  const [editing, setEditing] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [formResumo, setFormResumo] = useState("");
  const [formTelefone, setFormTelefone] = useState("");
  const [formTelefonePublico, setFormTelefonePublico] = useState(false);
  const [formEspecialidades, setFormEspecialidades] = useState("");
  const [formServicos, setFormServicos] = useState("");
  const [formPortfolioUrl, setFormPortfolioUrl] = useState("");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [formDisponibilidade, setFormDisponibilidade] = useState("");
  const [formBairroId, setFormBairroId] = useState("");
  const [formCategoriaIds, setFormCategoriaIds] = useState<number[]>([]);

  // Redes sociais -- adicionar/remover (VSD26).
  const [novaRedePlataforma, setNovaRedePlataforma] = useState("");
  const [novaRedeUrl, setNovaRedeUrl] = useState("");
  const [redeSocialSaving, setRedeSocialSaving] = useState(false);
  const [redeSocialRemovingId, setRedeSocialRemovingId] = useState<
    number | null
  >(null);
  const [redeSocialError, setRedeSocialError] = useState<string | null>(null);

  // Imagens de trabalho -- enviar/excluir (VSD26).
  const imagensInputRef = useRef<HTMLInputElement>(null);
  const [imagemUploading, setImagemUploading] = useState(false);
  const [imagemRemovingId, setImagemRemovingId] = useState<number | null>(
    null,
  );
  const [imagemError, setImagemError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const supabase = getSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (active) setAdminId(user?.id ?? null);

        const result = await fetchArtistaDetail(artistaId);
        if (!active) return;

        if (!result) {
          setState("error");
          return;
        }

        setArtista(result.artista);
        setRedesSociais(result.redesSociais);
        setCategorias(result.categorias);
        setHistorico(result.historico);
        setBairrosOptions(result.bairrosOptions);
        setCategoriasOptions(result.categoriasOptions);
        setImagensTrabalho(result.imagensTrabalho);
        setState("ready");
      } catch (err) {
        console.error("Erro inesperado ao carregar artista:", err);
        if (active) setState("error");
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [artistaId]);

  async function registrarDecisao(
    novoStatus: "aprovado" | "reprovado",
    motivoTexto: string | null,
  ) {
    if (!adminId || actionStatus === "loading") return;
    setActionStatus("loading");
    setActionWarning(null);

    try {
      const supabase = getSupabaseBrowserClient();

      const { error: updateError } = await supabase
        .from("artista")
        .update({
          status: novoStatus,
          motivo_status: motivoTexto,
          // "aprovado_por" só faz sentido semântico numa aprovação -- quem
          // reprova/revoga fica registrado em historico_analise (abaixo),
          // não nesta coluna. Numa reprovação, limpa explicitamente pra
          // null em vez de deixar como estava: sem isso, revogar uma
          // aprovação anterior (status volta pra "reprovado" reusando este
          // mesmo fluxo) deixava a coluna apontando pro admin que tinha
          // aprovado antes -- dado de auditoria obsoleto. Achado do gate de
          // testes (Ken).
          aprovado_por: novoStatus === "aprovado" ? adminId : null,
        })
        .eq("artista_id", artistaId);

      if (updateError) {
        console.error("Erro ao atualizar status do artista:", updateError);
        setActionStatus("error");
        return;
      }

      const { error: historicoError } = await supabase
        .from("historico_analise")
        .insert({
          artista_id: artistaId,
          usuario_id: adminId,
          acao: novoStatus === "aprovado" ? "aprovacao" : "reprovacao",
          motivo: motivoTexto,
        });

      if (historicoError) {
        console.error("Erro ao registrar histórico de análise:", historicoError);
        setActionWarning(
          "Status atualizado, mas não foi possível registrar no histórico de análises.",
        );
      }

      const refreshed = await fetchArtistaDetail(artistaId);
      if (refreshed) {
        setArtista(refreshed.artista);
        setRedesSociais(refreshed.redesSociais);
        setCategorias(refreshed.categorias);
        setHistorico(refreshed.historico);
        setBairrosOptions(refreshed.bairrosOptions);
        setCategoriasOptions(refreshed.categoriasOptions);
        setImagensTrabalho(refreshed.imagensTrabalho);
      }

      setRejecting(false);
      setMotivo("");
      setActionStatus("idle");
    } catch (err) {
      console.error("Erro inesperado ao registrar decisão:", err);
      setActionStatus("error");
    }
  }

  // "Credenciado" decide quem aparece em "Talentos em destaque" na home
  // (ver `featuredOnHome` em src/lib/supabase/artistas-publicos.ts) -- por
  // isso vira um toggle editável aqui, não só um campo de leitura.
  async function toggleCredenciado() {
    if (!artista || credenciadoLoading) return;
    setCredenciadoLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const novoValor = !artista.credenciado;
      const { error } = await supabase
        .from("artista")
        .update({ credenciado: novoValor })
        .eq("artista_id", artista.artista_id);

      if (error) {
        console.error("Erro ao atualizar credenciado:", error);
        return;
      }
      setArtista({ ...artista, credenciado: novoValor });
    } finally {
      setCredenciadoLoading(false);
    }
  }

  function startEditing() {
    if (!artista) return;
    setFormResumo(artista.resumo ?? "");
    setFormTelefone(artista.telefone ?? "");
    setFormTelefonePublico(artista.telefone_publico);
    setFormEspecialidades(artista.especialidades ?? "");
    setFormServicos(artista.servicos ?? "");
    setFormPortfolioUrl(artista.portfolio_url ?? "");
    setFormVideoUrl(artista.video_url ?? "");
    setFormDisponibilidade(artista.disponibilidade ?? "");
    setFormBairroId(artista.bairro_id != null ? String(artista.bairro_id) : "");
    setFormCategoriaIds(categorias.map((item) => item.categoria_id));
    setEditError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setEditError(null);
  }

  function toggleFormCategoria(categoriaId: number) {
    setFormCategoriaIds((prev) =>
      prev.includes(categoriaId)
        ? prev.filter((id) => id !== categoriaId)
        : [...prev, categoriaId],
    );
  }

  async function saveEdit() {
    if (!artista || editSaving) return;
    setEditSaving(true);
    setEditError(null);

    try {
      const supabase = getSupabaseBrowserClient();

      const { error: updateError } = await supabase
        .from("artista")
        .update({
          resumo: formResumo.trim() || null,
          telefone: formTelefone.trim() || null,
          telefone_publico: formTelefonePublico,
          especialidades: formEspecialidades.trim() || null,
          servicos: formServicos.trim() || null,
          portfolio_url: formPortfolioUrl.trim() || null,
          video_url: formVideoUrl.trim() || null,
          disponibilidade: formDisponibilidade || null,
          bairro_id: formBairroId === "" ? null : Number(formBairroId),
        })
        .eq("artista_id", artista.artista_id);

      if (updateError) {
        console.error("Erro ao salvar edição do cadastro:", updateError);
        setEditError("Não foi possível salvar as alterações agora. Tente novamente.");
        setEditSaving(false);
        return;
      }

      // Categorias (N:N) -- sincroniza `artista_categoria` com a seleção
      // nova em vez de apagar tudo e reinserir, pra não perder o
      // `categoria_id` de linhas que não mudaram.
      const categoriaIdsAtuais = categorias.map((item) => item.categoria_id);
      const paraAdicionar = formCategoriaIds.filter(
        (id) => !categoriaIdsAtuais.includes(id),
      );
      const paraRemover = categoriaIdsAtuais.filter(
        (id) => !formCategoriaIds.includes(id),
      );

      let categoriaFalhou = false;

      if (paraAdicionar.length > 0) {
        const { error } = await supabase.from("artista_categoria").insert(
          paraAdicionar.map((categoriaId) => ({
            artista_id: artista.artista_id,
            categoria_id: categoriaId,
          })),
        );
        if (error) {
          console.error("Erro ao adicionar categorias:", error);
          categoriaFalhou = true;
        }
      }

      if (paraRemover.length > 0) {
        const { error } = await supabase
          .from("artista_categoria")
          .delete()
          .eq("artista_id", artista.artista_id)
          .in("categoria_id", paraRemover);
        if (error) {
          console.error("Erro ao remover categorias:", error);
          categoriaFalhou = true;
        }
      }

      const refreshed = await fetchArtistaDetail(artista.artista_id);
      if (refreshed) {
        setArtista(refreshed.artista);
        setRedesSociais(refreshed.redesSociais);
        setCategorias(refreshed.categorias);
        setHistorico(refreshed.historico);
        setBairrosOptions(refreshed.bairrosOptions);
        setCategoriasOptions(refreshed.categoriasOptions);
        setImagensTrabalho(refreshed.imagensTrabalho);
      }

      setEditing(false);
      setEditSaving(false);
      setActionWarning(
        categoriaFalhou
          ? "Cadastro salvo, mas houve um problema ao atualizar as categorias."
          : null,
      );
    } catch (err) {
      console.error("Erro inesperado ao salvar edição do cadastro:", err);
      setEditError("Não foi possível salvar as alterações agora. Tente novamente.");
      setEditSaving(false);
    }
  }

  async function adicionarRedeSocial() {
    if (!artista || redeSocialSaving) return;
    const plataforma = novaRedePlataforma.trim();
    const url = novaRedeUrl.trim();
    if (!plataforma || !url) return;

    setRedeSocialSaving(true);
    setRedeSocialError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from("rede_social").insert({
        artista_id: artista.artista_id,
        plataforma,
        url,
      });

      if (error) {
        console.error("Erro ao adicionar rede social:", error);
        setRedeSocialError("Não foi possível adicionar essa rede social.");
        return;
      }

      const refreshed = await fetchArtistaDetail(artista.artista_id);
      if (refreshed) setRedesSociais(refreshed.redesSociais);
      setNovaRedePlataforma("");
      setNovaRedeUrl("");
    } finally {
      setRedeSocialSaving(false);
    }
  }

  async function removerRedeSocial(redeSocialId: number) {
    if (!artista) return;
    setRedeSocialRemovingId(redeSocialId);
    setRedeSocialError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("rede_social")
        .delete()
        .eq("rede_social_id", redeSocialId);

      if (error) {
        console.error("Erro ao remover rede social:", error);
        setRedeSocialError("Não foi possível remover essa rede social.");
        return;
      }

      setRedesSociais((prev) =>
        prev.filter((item) => item.rede_social_id !== redeSocialId),
      );
    } finally {
      setRedeSocialRemovingId(null);
    }
  }

  function toPublicImageUrl(path: string): string {
    const supabase = getSupabaseBrowserClient();
    return supabase.storage.from("artistas").getPublicUrl(path).data
      .publicUrl;
  }

  async function enviarImagensTrabalho() {
    if (!artista) return;
    const files = Array.from(imagensInputRef.current?.files ?? []);
    if (files.length === 0) return;

    setImagemUploading(true);
    setImagemError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      let ordemAtual = imagensTrabalho.length;
      let falhou = false;

      for (const file of files) {
        // Nome único (timestamp + ordem + nome original) -- diferente do
        // path previsível do /cadastro (índice simples), já que aqui pode
        // haver várias rodadas de upload pro mesmo artista.
        const path = `artistas/${artista.artista_id}/trabalhos/${Date.now()}-${ordemAtual}-${file.name}`;

        const { error: uploadError } = await supabase.storage
          .from("artistas")
          .upload(path, file);

        if (uploadError) {
          console.error("Erro ao enviar imagem de trabalho:", uploadError);
          falhou = true;
          continue;
        }

        const { error: insertError } = await supabase
          .from("artista_imagem_trabalho")
          .insert({
            artista_id: artista.artista_id,
            path,
            ordem: ordemAtual,
          });

        if (insertError) {
          console.error(
            "Erro ao salvar imagem de trabalho:",
            insertError,
          );
          falhou = true;
          continue;
        }

        ordemAtual += 1;
      }

      const refreshed = await fetchArtistaDetail(artista.artista_id);
      if (refreshed) setImagensTrabalho(refreshed.imagensTrabalho);

      if (falhou) {
        setImagemError(
          "Algumas imagens não puderam ser enviadas. Tente novamente.",
        );
      }
      if (imagensInputRef.current) imagensInputRef.current.value = "";
    } finally {
      setImagemUploading(false);
    }
  }

  async function removerImagemTrabalho(imagem: ImagemTrabalho) {
    if (!artista) return;
    setImagemRemovingId(imagem.imagem_id);
    setImagemError(null);
    try {
      const supabase = getSupabaseBrowserClient();

      const { error: removeError } = await supabase.storage
        .from("artistas")
        .remove([imagem.path]);
      if (removeError) {
        // Não bloqueia a remoção da linha por isso -- pior caso é um
        // arquivo órfão no Storage, não uma imagem "fantasma" que o admin
        // não conseguiu apagar.
        console.error(
          "Erro ao remover arquivo do Storage (removendo a linha mesmo assim):",
          removeError,
        );
      }

      const { error: deleteError } = await supabase
        .from("artista_imagem_trabalho")
        .delete()
        .eq("imagem_id", imagem.imagem_id);

      if (deleteError) {
        console.error("Erro ao remover imagem de trabalho:", deleteError);
        setImagemError("Não foi possível remover essa imagem.");
        return;
      }

      setImagensTrabalho((prev) =>
        prev.filter((item) => item.imagem_id !== imagem.imagem_id),
      );
    } finally {
      setImagemRemovingId(null);
    }
  }

  if (state === "loading") {
    return <p className="text-sm text-muted-foreground">Carregando...</p>;
  }

  if (state === "error" || !artista) {
    return (
      <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
        Não foi possível carregar este cadastro.
      </p>
    );
  }

  return (
    <div>
      <Link
        href="/admin/artistas"
        className="flex items-center gap-2 text-sm font-semibold text-foreground/70 hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Voltar
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-heading text-2xl font-bold text-foreground">
              {artista.nome_artistico}
            </h1>
            <StatusBadge status={artista.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {artista.nome_civil} · {artista.usuario?.email ?? "e-mail indisponível"}
          </p>
        </div>

        {!editing && (
          <div className="flex flex-wrap gap-2">
            {!rejecting && (
              <button
                type="button"
                onClick={startEditing}
                disabled={actionStatus === "loading"}
                className="flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Editar cadastro
              </button>
            )}

            {artista.status !== "aprovado" && !rejecting && (
              <>
                <button
                  type="button"
                  onClick={() => registrarDecisao("aprovado", null)}
                  disabled={actionStatus === "loading"}
                  className="flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Aprovar
                </button>
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  disabled={actionStatus === "loading"}
                  className="flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Reprovar
                </button>
              </>
            )}

            {artista.status === "aprovado" && !rejecting && (
              <button
                type="button"
                onClick={() => setRejecting(true)}
                disabled={actionStatus === "loading"}
                className="flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Revogar aprovação
              </button>
            )}
          </div>
        )}
      </div>

      {rejecting && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-5">
          <label
            htmlFor="motivo_status"
            className="block text-sm font-medium text-foreground"
          >
            {artista.status === "aprovado"
              ? "Motivo da revogação (obrigatório)"
              : "Motivo da reprovação (obrigatório)"}
          </label>
          <textarea
            id="motivo_status"
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            rows={3}
            className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={motivo.trim() === "" || actionStatus === "loading"}
              onClick={() => registrarDecisao("reprovado", motivo.trim())}
              className="flex h-10 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {artista.status === "aprovado"
                ? "Confirmar revogação"
                : "Confirmar reprovação"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRejecting(false);
                setMotivo("");
              }}
              className="flex h-10 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-secondary/60"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {actionStatus === "error" && (
        <p role="alert" className="mt-3 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
          Não foi possível registrar a decisão agora. Tente novamente.
        </p>
      )}
      {actionWarning && (
        <p role="alert" className="mt-3 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
          {actionWarning}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Identificação
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Tipo de cadastro" value={artista.tipo_agente === "pessoa_fisica" ? "Pessoa física" : "Pessoa jurídica"} />
              <Field label={artista.tipo_agente === "pessoa_fisica" ? "CPF" : "CNPJ"} value={artista.cpf ?? artista.cnpj ?? "–"} />

              {editing ? (
                <div>
                  <label
                    htmlFor="edit_telefone"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Telefone
                  </label>
                  <input
                    id="edit_telefone"
                    type="text"
                    value={formTelefone}
                    onChange={(event) => setFormTelefone(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-foreground/80">
                    <input
                      type="checkbox"
                      checked={formTelefonePublico}
                      onChange={(event) =>
                        setFormTelefonePublico(event.target.checked)
                      }
                    />
                    Telefone visível publicamente
                  </label>
                </div>
              ) : (
                <Field
                  label="Telefone"
                  value={
                    artista.telefone
                      ? `${artista.telefone}${artista.telefone_publico ? " (público)" : " (privado)"}`
                      : "–"
                  }
                />
              )}

              {editing ? (
                <div>
                  <label
                    htmlFor="edit_bairro"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Bairro
                  </label>
                  <select
                    id="edit_bairro"
                    value={formBairroId}
                    onChange={(event) => setFormBairroId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value="">— nenhum —</option>
                    {bairrosOptions.map((bairro) => (
                      <option key={bairro.bairro_id} value={bairro.bairro_id}>
                        {bairro.nome}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <Field label="Bairro" value={artista.bairro?.nome ?? "–"} />
              )}

              <Field label="DRT" value={artista.drt ?? "–"} />
              <Field label="Tempo de atuação" value={artista.tempo_atuacao_anos ? `${artista.tempo_atuacao_anos} anos` : "–"} />
            </dl>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Sobre o trabalho
            </h2>

            {editing ? (
              <div>
                <label
                  htmlFor="edit_resumo"
                  className="mt-3 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Resumo
                </label>
                <textarea
                  id="edit_resumo"
                  value={formResumo}
                  onChange={(event) => setFormResumo(event.target.value)}
                  rows={4}
                  className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-foreground/80">
                {artista.resumo ?? "Sem descrição."}
              </p>
            )}

            {editing ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Categorias
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {categoriasOptions.map((categoria) => {
                    const selecionada = formCategoriaIds.includes(
                      categoria.categoria_id,
                    );
                    return (
                      <button
                        key={categoria.categoria_id}
                        type="button"
                        onClick={() =>
                          toggleFormCategoria(categoria.categoria_id)
                        }
                        aria-pressed={selecionada}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          selecionada
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card text-foreground hover:bg-secondary/60"
                        }`}
                      >
                        {categoria.nome}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {categorias.length === 0 ? (
                  <span className="text-sm text-muted-foreground">
                    Nenhuma categoria selecionada.
                  </span>
                ) : (
                  categorias.map((item) => (
                    <span
                      key={item.categoria_id}
                      className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      {item.categoria?.nome ?? "–"}
                    </span>
                  ))
                )}
              </div>
            )}

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {editing ? (
                <div>
                  <label
                    htmlFor="edit_especialidades"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Especialidades (separadas por vírgula)
                  </label>
                  <input
                    id="edit_especialidades"
                    type="text"
                    value={formEspecialidades}
                    onChange={(event) =>
                      setFormEspecialidades(event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
              ) : (
                <Field label="Especialidades" value={artista.especialidades ?? "–"} />
              )}

              {editing ? (
                <div>
                  <label
                    htmlFor="edit_servicos"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Serviços (separados por vírgula)
                  </label>
                  <input
                    id="edit_servicos"
                    type="text"
                    value={formServicos}
                    onChange={(event) => setFormServicos(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
              ) : (
                <Field label="Serviços" value={artista.servicos ?? "–"} />
              )}

              {editing ? (
                <div>
                  <label
                    htmlFor="edit_disponibilidade"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Disponibilidade
                  </label>
                  <select
                    id="edit_disponibilidade"
                    value={formDisponibilidade}
                    onChange={(event) =>
                      setFormDisponibilidade(event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value="">— nenhuma —</option>
                    {DISPONIBILIDADE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <Field label="Disponibilidade" value={artista.disponibilidade ?? "–"} />
              )}

              <Field label="Atende público infantil" value={artista.atende_publico_infantil ? "Sim" : "Não"} />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Credenciado
                </dt>
                <dd className="mt-1">
                  <button
                    type="button"
                    onClick={toggleCredenciado}
                    disabled={credenciadoLoading}
                    aria-pressed={artista.credenciado}
                    className={`flex h-8 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      artista.credenciado
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-card text-foreground hover:bg-secondary/60"
                    }`}
                  >
                    {artista.credenciado ? "Sim — em destaque na home" : "Não"}
                  </button>
                </dd>
              </div>
            </dl>

            {editing ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit_portfolio_url"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Portfólio (URL)
                  </label>
                  <input
                    id="edit_portfolio_url"
                    type="text"
                    value={formPortfolioUrl}
                    onChange={(event) =>
                      setFormPortfolioUrl(event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit_video_url"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Vídeo (URL)
                  </label>
                  <input
                    id="edit_video_url"
                    type="text"
                    value={formVideoUrl}
                    onChange={(event) => setFormVideoUrl(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>
            ) : (
              (artista.portfolio_url || artista.video_url) && (
                <div className="mt-4 space-y-1 text-sm">
                  {artista.portfolio_url && (
                    <p>
                      <span className="text-muted-foreground">Portfólio: </span>
                      <SafeLink url={artista.portfolio_url} />
                    </p>
                  )}
                  {artista.video_url && (
                    <p>
                      <span className="text-muted-foreground">Vídeo: </span>
                      <SafeLink url={artista.video_url} />
                    </p>
                  )}
                </div>
              )
            )}

            {editing && (
              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={editSaving}
                  className="flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {editSaving ? "Salvando..." : "Salvar"}
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={editSaving}
                  className="flex h-10 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancelar
                </button>
                {editError && (
                  <span role="alert" className="text-sm text-accent">
                    {editError}
                  </span>
                )}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Redes sociais
            </h2>

            {redesSociais.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Nenhuma rede social cadastrada.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {redesSociais.map((rede) => (
                  <li
                    key={rede.rede_social_id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span>
                      <span className="text-muted-foreground">
                        {rede.plataforma}:{" "}
                      </span>
                      <SafeLink url={rede.url} />
                    </span>
                    <button
                      type="button"
                      onClick={() => removerRedeSocial(rede.rede_social_id)}
                      disabled={redeSocialRemovingId === rede.rede_social_id}
                      aria-label={`Remover rede social ${rede.plataforma}`}
                      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex flex-wrap items-end gap-2">
              <div>
                <label
                  htmlFor="nova_rede_plataforma"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Plataforma
                </label>
                <input
                  id="nova_rede_plataforma"
                  type="text"
                  value={novaRedePlataforma}
                  onChange={(event) =>
                    setNovaRedePlataforma(event.target.value)
                  }
                  placeholder="instagram"
                  className="mt-1 w-32 rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="nova_rede_url"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  URL
                </label>
                <input
                  id="nova_rede_url"
                  type="text"
                  value={novaRedeUrl}
                  onChange={(event) => setNovaRedeUrl(event.target.value)}
                  placeholder="https://instagram.com/..."
                  className="mt-1 w-full rounded-lg border border-input-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
              <button
                type="button"
                onClick={adicionarRedeSocial}
                disabled={
                  redeSocialSaving ||
                  !novaRedePlataforma.trim() ||
                  !novaRedeUrl.trim()
                }
                className="flex h-9 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Adicionar
              </button>
            </div>
            {redeSocialError && (
              <p role="alert" className="mt-2 text-sm text-accent">
                {redeSocialError}
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Imagens
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {artista.foto_path
                ? `Foto de perfil enviada (${artista.foto_path}). Visualização direta fica disponível assim que o espaço de armazenamento (Storage) estiver configurado.`
                : "Nenhuma foto de perfil enviada."}
            </p>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Imagens de trabalho (portfólio)
              </p>

              {imagensTrabalho.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Nenhuma imagem de trabalho enviada.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {imagensTrabalho.map((imagem) => (
                    <div key={imagem.imagem_id} className="group relative">
                      {/* eslint-disable-next-line @next/next/no-img-element -- bucket já resolve pra URL pública estável; não precisa do pipeline de otimização do next/image aqui. */}
                      <img
                        src={toPublicImageUrl(imagem.path)}
                        alt={`Trabalho de ${artista.nome_artistico}`}
                        className="aspect-square w-full rounded-xl border border-border object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removerImagemTrabalho(imagem)}
                        disabled={imagemRemovingId === imagem.imagem_id}
                        aria-label="Remover esta imagem de trabalho"
                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-soft transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3">
                <input
                  ref={imagensInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={enviarImagensTrabalho}
                  disabled={imagemUploading}
                  className="text-sm text-foreground/80"
                />
                {imagemUploading && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enviando...
                  </p>
                )}
                {imagemError && (
                  <p role="alert" className="mt-1 text-sm text-accent">
                    {imagemError}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Histórico de análises
          </h2>
          {historico.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhuma decisão registrada ainda.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {historico.map((item) => (
                <li key={item.historico_id} className="border-l-2 border-border pl-3">
                  <p className="text-sm font-semibold text-foreground">
                    {item.acao === "aprovacao" ? "Aprovado" : item.acao === "reprovacao" ? "Reprovado" : item.acao}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.criado_em).toLocaleString("pt-BR")}
                    {item.usuario?.email ? ` · ${item.usuario.email}` : ""}
                  </p>
                  {item.motivo && (
                    <p className="mt-1 text-sm text-foreground/80">{item.motivo}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-foreground">{value}</dd>
    </div>
  );
}

// Achado do gate de segurança: só renderiza como link clicável (<a href>)
// quando o esquema é http/https -- esses valores são texto livre do
// próprio artista no cadastro, sem CHECK de esquema no banco. Um valor como
// "javascript:..." ainda é mostrado (o admin precisa ver o que foi
// submetido), só não clicável.
function SafeLink({ url }: { url: string }) {
  if (!isSafeHttpUrl(url)) {
    return <span className="text-foreground/80">{url}</span>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary hover:underline"
    >
      {url}
    </a>
  );
}
