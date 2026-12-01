import {
  CircleCheck,
  Handshake,
  Search,
  Shield,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

type Step = {
  number: string;
  title: string;
  icon: LucideIcon;
};

const steps: Step[] = [
  { number: "01", title: "Um artista se cadastra.", icon: UserPlus },
  { number: "02", title: "A Prefeitura analisa e aprova.", icon: Shield },
  {
    number: "03",
    title: "O artista ganha um perfil profissional.",
    icon: CircleCheck,
  },
  {
    number: "04",
    title: "A população pesquisa e encontra artistas.",
    icon: Search,
  },
  {
    number: "05",
    title: "Novas oportunidades e contratações são geradas.",
    icon: Handshake,
  },
];

export function HowItWorksSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wider text-accent">
        Como funciona
      </p>
      <h2 className="mt-2 font-heading text-4xl font-bold text-foreground">
        Do cadastro à contratação, em 5 passos
      </h2>

      <div className="mt-10 grid gap-4 md:grid-cols-5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="rounded-3xl border border-border bg-card p-6 shadow-soft"
            >
              <span className="text-5xl font-extrabold text-secondary">
                {step.number}
              </span>
              <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-medium text-foreground">
                {step.title}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
