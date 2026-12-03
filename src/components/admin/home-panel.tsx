"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  HOME_BENEFIT_ICON_FALLBACK,
  HOME_HOW_IT_WORKS_ICON_FALLBACK,
  resolveHomeIcon,
} from "@/lib/home-icons";
import {
  HomeHeroForm,
  type HomeHeroFormValues,
} from "@/components/admin/home-hero-form";
import {
  HomeConnectionForm,
  type HomeConnectionFormValues,
} from "@/components/admin/home-connection-form";
import {
  HomeStepForm,
  type HomeStepFormValues,
} from "@/components/admin/home-step-form";
import {
  HomeBenefitForm,
  type HomeBenefitFormValues,
} from "@/components/admin/home-benefit-form";

type HomeHero = {
  badge_texto: string;
  titulo_prefixo: string;
  titulo_destaque: string;
  titulo_sufixo: string;
  subtitulo: string;
  cta_primario_label: string;
  cta_secundario_label: string;
  chips: string[];
};

type HomeConnection = {
  titulo: string;
  chain: string[];
  cta_primario_label: string;
  cta_secundario_label: string;
};

type HomeStep = {
  step_id: number;
  numero: string;
  titulo: string;
  icone: string;
  ordem: number;
};

type HomeBenefit = {
  benefit_id: number;
  eyebrow: string;
  titulo: string;
  icone: string;
  ordem: number;
};

/** Converte uma lista separada por vírgula num text[] -- mesma convenção de
 * `especialidades` já usada no resto do projeto. */
function parseList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function fetchHero(): Promise<HomeHero | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_hero")
    .select(
      "badge_texto, titulo_prefixo, titulo_destaque, titulo_sufixo, subtitulo, cta_primario_label, cta_secundario_label, chips",
    )
    .eq("id", 1)
    .maybeSingle<HomeHero>();

  if (error) {
    console.error("Erro ao carregar hero da home:", error);
    return null;
  }
  return data;
}

async function fetchConnection(): Promise<HomeConnection | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_connection")
    .select("titulo, chain, cta_primario_label, cta_secundario_label")
    .eq("id", 1)
    .maybeSingle<HomeConnection>();

  if (error) {
    console.error("Erro ao carregar seção de conexão da home:", error);
    return null;
  }
  return data;
}

async function fetchSteps(): Promise<HomeStep[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_how_it_works_step")
    .select("step_id, numero, titulo, icone, ordem")
    .order("ordem")
    .returns<HomeStep[]>();

  if (error) {
    console.error("Erro ao carregar passos de 'Como Funciona':", error);
    return null;
  }
  return data ?? [];
}

async function fetchBenefits(): Promise<HomeBenefit[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("home_benefit")
    .select("benefit_id, eyebrow, titulo, icone, ordem")
    .order("ordem")
    .returns<HomeBenefit[]>();

  if (error) {
    console.error("Erro ao carregar cards de 'Benefícios':", error);
    return null;
  }
  return data ?? [];
}

function heroToFormValues(hero: HomeHero): HomeHeroFormValues {
  return { ...hero, chips: hero.chips.join(", ") };
}

function connectionToFormValues(
  connection: HomeConnection,
): HomeConnectionFormValues {
  return { ...connection, chain: connection.chain.join(", ") };
}

function stepToFormValues(step: HomeStep): HomeStepFormValues {
  return {
    numero: step.numero,
    titulo: step.titulo,
    icone: step.icone,
    ordem: step.ordem.toString(),
  };
}

function benefitToFormValues(benefit: HomeBenefit): HomeBenefitFormValues {
  return {
    eyebrow: benefit.eyebrow,
    titulo: benefit.titulo,
    icone: benefit.icone,
    ordem: benefit.ordem.toString(),
  };
}

/**
 * Gestão do conteúdo estático da home (Hero, "Como Funciona", "Benefícios" e
 * "Conexão" -- ver supabase/migrations/0008_home_content.sql). Antes 100%
 * hardcoded nos componentes de `src/components/sections/*`.
 *
 * Hero e Conexão são singletons (id=1 fixo): só edição, sem criar/excluir
 * linha. "Como Funciona" e "Benefícios" são listas com CRUD completo + ordem
 * + ícone via select, mesmo padrão de `SobrePanel`/`SobreCardForm`.
 */
export function HomePanel() {
  const [hero, setHero] = useState<HomeHero | null | undefined>(undefined);
  const [connection, setConnection] = useState<
    HomeConnection | null | undefined
  >(undefined);
  const [steps, setSteps] = useState<HomeStep[] | null>(null);
  const [benefits, setBenefits] = useState<HomeBenefit[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [addingStep, setAddingStep] = useState(false);
  const [editingStepId, setEditingStepId] = useState<number | null>(null);
  const [deletingStepId, setDeletingStepId] = useState<number | null>(null);

  const [addingBenefit, setAddingBenefit] = useState(false);
  const [editingBenefitId, setEditingBenefitId] = useState<number | null>(
    null,
  );
  const [deletingBenefitId, setDeletingBenefitId] = useState<number | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      const [heroData, connectionData, stepsData, benefitsData] =
        await Promise.all([
          fetchHero(),
          fetchConnection(),
          fetchSteps(),
          fetchBenefits(),
        ]);
      if (!active) return;

      if (
        heroData === null ||
        connectionData === null ||
        stepsData === null ||
        benefitsData === null
      ) {
        setLoadError(true);
        return;
      }

      setHero(heroData);
      setConnection(connectionData);
      setSteps(stepsData);
      setBenefits(benefitsData);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

  async function refreshSteps() {
    const data = await fetchSteps();
    if (data !== null) setSteps(data);
  }

  async function refreshBenefits() {
    const data = await fetchBenefits();
    if (data !== null) setBenefits(data);
  }

  async function handleSaveHero(values: HomeHeroFormValues): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    const payload = {
      badge_texto: values.badge_texto.trim(),
      titulo_prefixo: values.titulo_prefixo.trim(),
      titulo_destaque: values.titulo_destaque.trim(),
      titulo_sufixo: values.titulo_sufixo.trim(),
      subtitulo: values.subtitulo.trim(),
      cta_primario_label: values.cta_primario_label.trim(),
      cta_secundario_label: values.cta_secundario_label.trim(),
      chips: parseList(values.chips),
    };
    const { error } = await supabase
      .from("home_hero")
      .update(payload)
      .eq("id", 1);

    if (error) {
      console.error("Erro ao salvar hero da home:", error);
      return false;
    }
    setHero(payload);
    return true;
  }

  async function handleSaveConnection(
    values: HomeConnectionFormValues,
  ): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    const payload = {
      titulo: values.titulo.trim(),
      chain: parseList(values.chain),
      cta_primario_label: values.cta_primario_label.trim(),
      cta_secundario_label: values.cta_secundario_label.trim(),
    };
    const { error } = await supabase
      .from("home_connection")
      .update(payload)
      .eq("id", 1);

    if (error) {
      console.error("Erro ao salvar seção de conexão da home:", error);
      return false;
    }
    setConnection(payload);
    return true;
  }

  async function handleSaveStep(
    stepId: number | null,
    values: HomeStepFormValues,
  ): Promise<boolean> {
    const ordemParsed = Number(values.ordem.trim());
    const payload = {
      numero: values.numero.trim(),
      titulo: values.titulo.trim(),
      icone: values.icone,
      ordem: Number.isNaN(ordemParsed) ? 0 : ordemParsed,
    };

    const supabase = getSupabaseBrowserClient();
    const { error } = stepId
      ? await supabase
          .from("home_how_it_works_step")
          .update(payload)
          .eq("step_id", stepId)
      : await supabase.from("home_how_it_works_step").insert(payload);

    if (error) {
      console.error("Erro ao salvar passo de 'Como Funciona':", error);
      return false;
    }

    setAddingStep(false);
    setEditingStepId(null);
    await refreshSteps();
    return true;
  }

  async function handleDeleteStep(stepId: number) {
    setDeleteError(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("home_how_it_works_step")
      .delete()
      .eq("step_id", stepId);

    if (error) {
      console.error("Erro ao excluir passo de 'Como Funciona':", error);
      setDeleteError("Não foi possível excluir.");
      return;
    }
    setDeletingStepId(null);
    await refreshSteps();
  }

  async function handleSaveBenefit(
    benefitId: number | null,
    values: HomeBenefitFormValues,
  ): Promise<boolean> {
    const ordemParsed = Number(values.ordem.trim());
    const payload = {
      eyebrow: values.eyebrow.trim(),
      titulo: values.titulo.trim(),
      icone: values.icone,
      ordem: Number.isNaN(ordemParsed) ? 0 : ordemParsed,
    };

    const supabase = getSupabaseBrowserClient();
    const { error } = benefitId
      ? await supabase
          .from("home_benefit")
          .update(payload)
          .eq("benefit_id", benefitId)
      : await supabase.from("home_benefit").insert(payload);

    if (error) {
      console.error("Erro ao salvar card de 'Benefícios':", error);
      return false;
    }

    setAddingBenefit(false);
    setEditingBenefitId(null);
    await refreshBenefits();
    return true;
  }

  async function handleDeleteBenefit(benefitId: number) {
    setDeleteError(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("home_benefit")
      .delete()
      .eq("benefit_id", benefitId);

    if (error) {
      console.error("Erro ao excluir card de 'Benefícios':", error);
      setDeleteError("Não foi possível excluir.");
      return;
    }
    setDeletingBenefitId(null);
    await refreshBenefits();
  }

  if (loadError) {
    return (
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Página Inicial
        </h1>
        <p className="mt-4 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
          Não foi possível carregar o conteúdo da home agora.
        </p>
      </div>
    );
  }

  if (
    hero === undefined ||
    connection === undefined ||
    steps === null ||
    benefits === null
  ) {
    return (
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Página Inicial
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Página Inicial
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Seções estáticas da home (/). Os destinos dos botões (CTAs) são
          fixos -- só o texto do botão é editável.
        </p>
      </div>

      <section>
        <h2 className="font-heading text-lg font-bold text-foreground">
          Hero
        </h2>
        <div className="mt-3">
          {hero ? (
            <HomeHeroForm
              initial={heroToFormValues(hero)}
              onSave={handleSaveHero}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Linha do Hero não encontrada.
            </p>
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Como Funciona
          </h2>
          {!addingStep && (
            <button
              type="button"
              onClick={() => setAddingStep(true)}
              className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Novo passo
            </button>
          )}
        </div>

        <div className="mt-3 space-y-3">
          {addingStep && (
            <HomeStepForm
              onSave={(values) => handleSaveStep(null, values)}
              onCancel={() => setAddingStep(false)}
            />
          )}

          {steps.length === 0 && !addingStep && (
            <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nenhum passo cadastrado ainda.
            </p>
          )}

          {steps.map((step) => {
            if (editingStepId === step.step_id) {
              return (
                <HomeStepForm
                  key={step.step_id}
                  initial={stepToFormValues(step)}
                  onSave={(values) => handleSaveStep(step.step_id, values)}
                  onCancel={() => setEditingStepId(null)}
                />
              );
            }

            if (deletingStepId === step.step_id) {
              return (
                <div
                  key={step.step_id}
                  className="rounded-2xl border border-border bg-accent/5 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-foreground">
                      Excluir passo &quot;{step.numero}&quot;?
                    </span>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.step_id)}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletingStepId(null);
                          setDeleteError(null);
                        }}
                        className="text-sm font-medium text-muted-foreground hover:underline"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                  {deleteError && (
                    <p role="alert" className="mt-1 text-xs text-accent">
                      {deleteError}
                    </p>
                  )}
                </div>
              );
            }

            const Icon = resolveHomeIcon(
              step.icone,
              HOME_HOW_IT_WORKS_ICON_FALLBACK,
            );
            return (
              <div
                key={step.step_id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <button
                  type="button"
                  onClick={() => setEditingStepId(step.step_id)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-river text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {step.numero}{" "}
                      <span className="font-normal text-muted-foreground">
                        (ordem {step.ordem})
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {step.titulo}
                    </p>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeletingStepId(step.step_id);
                  }}
                  aria-label={`Excluir passo ${step.numero}`}
                  className="flex-shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Benefícios
          </h2>
          {!addingBenefit && (
            <button
              type="button"
              onClick={() => setAddingBenefit(true)}
              className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Novo card
            </button>
          )}
        </div>

        <div className="mt-3 space-y-3">
          {addingBenefit && (
            <HomeBenefitForm
              onSave={(values) => handleSaveBenefit(null, values)}
              onCancel={() => setAddingBenefit(false)}
            />
          )}

          {benefits.length === 0 && !addingBenefit && (
            <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nenhum card cadastrado ainda.
            </p>
          )}

          {benefits.map((benefit) => {
            if (editingBenefitId === benefit.benefit_id) {
              return (
                <HomeBenefitForm
                  key={benefit.benefit_id}
                  initial={benefitToFormValues(benefit)}
                  onSave={(values) =>
                    handleSaveBenefit(benefit.benefit_id, values)
                  }
                  onCancel={() => setEditingBenefitId(null)}
                />
              );
            }

            if (deletingBenefitId === benefit.benefit_id) {
              return (
                <div
                  key={benefit.benefit_id}
                  className="rounded-2xl border border-border bg-accent/5 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-foreground">
                      Excluir &quot;{benefit.eyebrow}&quot;?
                    </span>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleDeleteBenefit(benefit.benefit_id)}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletingBenefitId(null);
                          setDeleteError(null);
                        }}
                        className="text-sm font-medium text-muted-foreground hover:underline"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                  {deleteError && (
                    <p role="alert" className="mt-1 text-xs text-accent">
                      {deleteError}
                    </p>
                  )}
                </div>
              );
            }

            const Icon = resolveHomeIcon(
              benefit.icone,
              HOME_BENEFIT_ICON_FALLBACK,
            );
            return (
              <div
                key={benefit.benefit_id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <button
                  type="button"
                  onClick={() => setEditingBenefitId(benefit.benefit_id)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-river text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {benefit.eyebrow}{" "}
                      <span className="font-normal text-muted-foreground">
                        (ordem {benefit.ordem})
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {benefit.titulo}
                    </p>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeletingBenefitId(benefit.benefit_id);
                  }}
                  aria-label={`Excluir ${benefit.eyebrow}`}
                  className="flex-shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="font-heading text-lg font-bold text-foreground">
          Conexão (fechamento da home)
        </h2>
        <div className="mt-3">
          {connection ? (
            <HomeConnectionForm
              initial={connectionToFormValues(connection)}
              onSave={handleSaveConnection}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Linha de Conexão não encontrada.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
