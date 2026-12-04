import { connection } from "next/server";
import { HOME_BENEFIT_ICON_FALLBACK, resolveHomeIcon } from "@/lib/home-icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type HomeBenefitRow = {
  eyebrow: string;
  titulo: string;
  icone: string;
};

/** Mesmo conteúdo que estava hardcoded aqui antes de VSD26-XX (e usado como
 * seed em 0008_home_content.sql) -- fallback só pro caso (raro) de a
 * consulta falhar, pra home nunca quebrar por fora do ar. */
const FALLBACK_BENEFITS: HomeBenefitRow[] = [
  {
    eyebrow: "PARA ARTISTAS",
    titulo: "Mais visibilidade e oportunidades",
    icone: "Music",
  },
  {
    eyebrow: "PARA A PREFEITURA",
    titulo: "Mais organização e facilidade para encontrar talentos locais",
    icone: "Landmark",
  },
  {
    eyebrow: "PARA A POPULAÇÃO",
    titulo: "Mais facilidade para descobrir e contratar artistas",
    icone: "Users",
  },
  {
    eyebrow: "PARA EMPRESAS E EVENTOS",
    titulo: "Encontrar profissionais culturais de forma rápida",
    icone: "Building2",
  },
];

async function fetchBenefits(): Promise<HomeBenefitRow[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_benefit")
    .select("eyebrow, titulo, icone")
    .order("ordem")
    .returns<HomeBenefitRow[]>();

  if (error || !data || data.length === 0) {
    console.error("Erro ao carregar cards de 'Benefícios':", error);
    return FALLBACK_BENEFITS;
  }
  return data;
}

/**
 * Seção "Benefícios" da home -- conteúdo vem de public.home_benefit (ver
 * supabase/migrations/0008_home_content.sql). Antes 100% hardcoded aqui.
 */
export async function BenefitsSection() {
  await connection();
  const benefits = await fetchBenefits();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h2 className="font-heading text-4xl font-bold text-foreground">
        Benefícios para toda a cidade
      </h2>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map((benefit, index) => {
          const Icon = resolveHomeIcon(
            benefit.icone,
            HOME_BENEFIT_ICON_FALLBACK,
          );
          return (
            <div
              key={`${benefit.eyebrow}-${index}`}
              className="rounded-3xl border border-border bg-card p-6 shadow-soft"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon className="h-6 w-6" />
              </span>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-accent">
                {benefit.eyebrow}
              </p>
              <p className="mt-2 text-base font-medium text-foreground">
                {benefit.titulo}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
