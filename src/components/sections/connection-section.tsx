import Link from "next/link";
import { connection } from "next/server";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type HomeConnectionRow = {
  titulo: string;
  chain: string[];
  cta_primario_label: string;
  cta_secundario_label: string;
};

/** Mesmo texto que estava hardcoded aqui antes de VSD26-XX (e usado como
 * seed em 0008_home_content.sql) -- fallback só pro caso (raro) de a
 * consulta falhar, pra home nunca quebrar por fora do ar. */
const FALLBACK_CONNECTION: HomeConnectionRow = {
  titulo:
    "Mais do que um cadastro: uma conexão entre talento e oportunidade.",
  chain: ["Artistas", "Prefeitura", "População", "Empresas", "Eventos"],
  cta_primario_label: "Explorar o Mapa Cultural",
  cta_secundario_label: "Ver painel da Prefeitura",
};

async function fetchHomeConnection(): Promise<HomeConnectionRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_connection")
    .select("titulo, chain, cta_primario_label, cta_secundario_label")
    .eq("id", 1)
    .maybeSingle<HomeConnectionRow>();

  if (error || !data) {
    console.error("Erro ao carregar seção de conexão da home:", error);
    return FALLBACK_CONNECTION;
  }
  return data;
}

/**
 * Seção de fechamento ("Conexão") da home -- conteúdo vem de
 * public.home_connection (singleton, id=1; ver
 * supabase/migrations/0008_home_content.sql). Antes 100% hardcoded aqui.
 *
 * CTAs: só o rótulo do botão é editável pelo admin -- o destino (href) fica
 * fixo neste componente (mesma decisão de segurança do Hero).
 */
export async function ConnectionSection() {
  await connection();
  const homeConnection = await fetchHomeConnection();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="rounded-[2.5rem] bg-ink px-6 py-14 text-ink-foreground sm:px-12">
        <h2 className="max-w-3xl font-heading text-4xl font-bold sm:text-5xl">
          {homeConnection.titulo}
        </h2>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {homeConnection.chain.map((item, index) => (
            <div key={item} className="flex items-center gap-3">
              <span className="rounded-full border border-ink-foreground/20 bg-ink-foreground/10 px-4 py-2 text-sm font-semibold text-ink-foreground shadow-soft">
                {item}
              </span>
              {index < homeConnection.chain.length - 1 && (
                <span className="text-lg text-ink-foreground/60" aria-hidden>
                  ↔
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/mapa"
            className="flex h-12 items-center justify-center rounded-full bg-accent px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            {homeConnection.cta_primario_label}
          </Link>
          <Link
            href="/sobre"
            className="flex h-12 items-center justify-center rounded-full border border-ink-foreground/40 bg-transparent px-7 text-base font-semibold text-ink-foreground transition-colors hover:bg-ink-foreground/10"
          >
            {homeConnection.cta_secundario_label}
          </Link>
        </div>
      </div>
    </section>
  );
}
