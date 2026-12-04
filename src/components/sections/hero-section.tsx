import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Map, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type HomeHeroRow = {
  badge_texto: string;
  titulo_prefixo: string;
  titulo_destaque: string;
  titulo_sufixo: string;
  subtitulo: string;
  cta_primario_label: string;
  cta_secundario_label: string;
  chips: string[];
};

/** Mesmo texto que estava hardcoded aqui antes de VSD26-XX (e usado como
 * seed em 0008_home_content.sql) -- fallback só pro caso (raro) de a
 * consulta falhar, pra home nunca quebrar por fora do ar. */
const FALLBACK_HERO: HomeHeroRow = {
  badge_texto: "Proposta de plataforma cultural · Piracicaba – SP",
  titulo_prefixo: "Encontre os",
  titulo_destaque: "talentos",
  titulo_sufixo: "de Piracicaba",
  subtitulo:
    "Uma plataforma para descobrir artistas, divulgar talentos locais e conectar pessoas, empresas e oportunidades culturais.",
  cta_primario_label: "Encontrar Artistas",
  cta_secundario_label: "Quero me Cadastrar",
  chips: [
    "Música",
    "Dança",
    "Teatro",
    "Artes Visuais",
    "Fotografia",
    "Artesanato",
    "Cultura Popular",
  ],
};

async function fetchHomeHero(): Promise<HomeHeroRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_hero")
    .select(
      "badge_texto, titulo_prefixo, titulo_destaque, titulo_sufixo, subtitulo, cta_primario_label, cta_secundario_label, chips",
    )
    .eq("id", 1)
    .maybeSingle<HomeHeroRow>();

  if (error || !data) {
    console.error("Erro ao carregar hero da home:", error);
    return FALLBACK_HERO;
  }
  return data;
}

/**
 * Hero da home -- conteúdo vem de public.home_hero (singleton, id=1; ver
 * supabase/migrations/0008_home_content.sql). Antes 100% hardcoded aqui.
 *
 * CTAs: só o rótulo do botão é editável pelo admin -- o destino (href) fica
 * fixo neste componente (decisão de segurança: evita que um campo de URL
 * livre no banco deixe um CTA da home apontar pra fora do site).
 */
export async function HeroSection() {
  await connection();
  const hero = await fetchHomeHero();

  return (
    <section className="relative overflow-hidden bg-sky">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            {hero.badge_texto}
          </span>

          <h1 className="mt-6 font-heading text-[clamp(2.5rem,6vw,72px)] font-extrabold leading-[1.02] tracking-tight text-foreground">
            {hero.titulo_prefixo}{" "}
            <span className="text-gradient-river">{hero.titulo_destaque}</span>{" "}
            {hero.titulo_sufixo}
          </h1>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            {hero.subtitulo}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/artistas"
              className="flex h-12 items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              {hero.cta_primario_label}
            </Link>
            <Link
              href="/cadastro"
              className="flex h-12 items-center justify-center rounded-full border border-border bg-white px-7 text-base font-semibold text-foreground transition-colors hover:bg-secondary/60"
            >
              {hero.cta_secundario_label}
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-2">
            {hero.chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-border bg-white px-4 py-1.5 text-sm text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-center">
          <div
            aria-hidden
            className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-river opacity-10 blur-2xl"
          />

          <div className="relative w-full max-w-md animate-float">
            <Image
              src="/images/hero.jpg"
              alt="Ilustração de talentos culturais de Piracicaba"
              width={1200}
              height={1200}
              priority
              className="w-full rounded-[2.5rem] border border-border shadow-lift"
            />

            <div className="absolute bottom-4 left-4 hidden items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-soft backdrop-blur sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
                <Map className="h-5 w-5" />
              </span>
              <div className="text-sm">
                <p className="font-heading font-bold text-foreground">
                  Mapa Cultural
                </p>
                <p className="text-muted-foreground">Artistas por região</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
