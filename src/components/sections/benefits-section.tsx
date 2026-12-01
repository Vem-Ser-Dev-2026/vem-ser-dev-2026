import { Building2, Landmark, Music, Users, type LucideIcon } from "lucide-react";

type Benefit = {
  eyebrow: string;
  title: string;
  icon: LucideIcon;
};

const benefits: Benefit[] = [
  {
    eyebrow: "PARA ARTISTAS",
    title: "Mais visibilidade e oportunidades",
    icon: Music,
  },
  {
    eyebrow: "PARA A PREFEITURA",
    title: "Mais organização e facilidade para encontrar talentos locais",
    icon: Landmark,
  },
  {
    eyebrow: "PARA A POPULAÇÃO",
    title: "Mais facilidade para descobrir e contratar artistas",
    icon: Users,
  },
  {
    eyebrow: "PARA EMPRESAS E EVENTOS",
    title: "Encontrar profissionais culturais de forma rápida",
    icon: Building2,
  },
];

export function BenefitsSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h2 className="font-heading text-4xl font-bold text-foreground">
        Benefícios para toda a cidade
      </h2>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map((benefit) => {
          const Icon = benefit.icon;
          return (
            <div
              key={benefit.eyebrow}
              className="rounded-3xl border border-border bg-card p-6 shadow-soft"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon className="h-6 w-6" />
              </span>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-accent">
                {benefit.eyebrow}
              </p>
              <p className="mt-2 text-base font-medium text-foreground">
                {benefit.title}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
