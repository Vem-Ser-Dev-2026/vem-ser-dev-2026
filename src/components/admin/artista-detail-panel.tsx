"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
  portfolio_url: string | null;
  video_url: string | null;
  disponibilidade: string | null;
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

type LoadState = "loading" | "error" | "ready";

type ArtistaDetailData = {
  artista: ArtistaDetail;
  redesSociais: RedeSocial[];
  categorias: CategoriaLink[];
  historico: HistoricoItem[];
};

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

  const [artistaRes, redesRes, categoriasRes, historicoRes] =
    await Promise.all([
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
  const [adminId, setAdminId] = useState<string | null>(null);

  const [rejecting, setRejecting] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [actionStatus, setActionStatus] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [actionWarning, setActionWarning] = useState<string | null>(null);
  const [credenciadoLoading, setCredenciadoLoading] = useState(false);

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

        {artista.status !== "aprovado" && !rejecting && (
          <div className="flex gap-2">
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
          </div>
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

      {rejecting && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-5">
          <label
            htmlFor="motivo_status"
            className="block text-sm font-medium text-foreground"
          >
            Motivo da reprovação (obrigatório)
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
              Confirmar reprovação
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
              <Field
                label="Telefone"
                value={
                  artista.telefone
                    ? `${artista.telefone}${artista.telefone_publico ? " (público)" : " (privado)"}`
                    : "–"
                }
              />
              <Field label="Bairro" value={artista.bairro?.nome ?? "–"} />
              <Field label="DRT" value={artista.drt ?? "–"} />
              <Field label="Tempo de atuação" value={artista.tempo_atuacao_anos ? `${artista.tempo_atuacao_anos} anos` : "–"} />
            </dl>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Sobre o trabalho
            </h2>
            <p className="mt-3 text-sm text-foreground/80">
              {artista.resumo ?? "Sem descrição."}
            </p>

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

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Especialidades" value={artista.especialidades ?? "–"} />
              <Field label="Disponibilidade" value={artista.disponibilidade ?? "–"} />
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

            {(artista.portfolio_url || artista.video_url) && (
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
            )}

            {redesSociais.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Redes sociais
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {redesSociais.map((rede) => (
                    <li key={rede.rede_social_id}>
                      <SafeLink url={rede.url} />
                    </li>
                  ))}
                </ul>
              </div>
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
