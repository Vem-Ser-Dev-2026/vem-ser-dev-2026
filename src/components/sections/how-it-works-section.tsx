import { connection } from "next/server";
import {
  HOME_HOW_IT_WORKS_ICON_FALLBACK,
  resolveHomeIcon,
} from "@/lib/home-icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type HomeStepRow = {
  numero: string;
  titulo: string;
  icone: string;
};

/** Mesmo conteúdo que estava hardcoded aqui antes de VSD26-XX (e usado como
 * seed em 0008_home_content.sql) -- fallback só pro caso (raro) de a
 * consulta falhar, pra home nunca quebrar por fora do ar. */
const FALLBACK_STEPS: HomeStepRow[] = [
  { numero: "01", titulo: "Um artista se cadastra.", icone: "UserPlus" },
  { numero: "02", titulo: "A Prefeitura analisa e aprova.", icone: "Shield" },
  {
    numero: "03",
    titulo: "O artista ganha um perfil profissional.",
    icone: "CircleCheck",
  },
  {
    numero: "04",
    titulo: "A população pesquisa e encontra artistas.",
    icone: "Search",
  },
  {
    numero: "05",
    titulo: "Novas oportunidades e contratações são geradas.",
    icone: "Handshake",
  },
];

async function fetchSteps(): Promise<HomeStepRow[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_how_it_works_step")
    .select("numero, titulo, icone")
    .order("ordem")
    .returns<HomeStepRow[]>();

  if (error || !data || data.length === 0) {
    console.error("Erro ao carregar passos de 'Como Funciona':", error);
    return FALLBACK_STEPS;
  }
  return data;
}

/**
 * Seção "Como Funciona" da home -- conteúdo vem de
 * public.home_how_it_works_step (ver supabase/migrations/0008_home_content.sql).
 * Antes 100% hardcoded aqui.
 */
export async function HowItWorksSection() {
  await connection();
  const steps = await fetchSteps();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wider text-accent">
        Como funciona
      </p>
      <h2 className="mt-2 font-heading text-4xl font-bold text-foreground">
        Do cadastro à contratação, em 5 passos
      </h2>

      <div className="mt-10 grid gap-4 md:grid-cols-5">
        {steps.map((step, index) => {
          const Icon = resolveHomeIcon(
            step.icone,
            HOME_HOW_IT_WORKS_ICON_FALLBACK,
          );
          return (
            <div
              key={`${step.numero}-${index}`}
              className="rounded-3xl border border-border bg-card p-6 shadow-soft"
            >
              <span className="text-5xl font-extrabold text-secondary">
                {step.numero}
              </span>
              <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-medium text-foreground">
                {step.titulo}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
