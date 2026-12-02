import type { Metadata } from "next";
import Link from "next/link";
import { Rocket, Target, Workflow, type LucideIcon } from "lucide-react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Sobre o Projeto | Arte Piracicaba",
  description:
    "Arte Piracicaba é uma solução sugerida para apresentação à Prefeitura de Piracicaba.",
};

type InfoCard = {
  title: string;
  text: string;
  icon: LucideIcon;
};

// Textos e ordem conferidos ao vivo no Golden Master (prefeideadev.lovable.app/sobre)
// em 2026-12-02 -- PRESERVE literal.
// REIMPLEMENT: o ícone do card "Como funciona" no Golden Master é `Layers`
// (lucide); aqui usamos `Workflow` -- equivalente visual (círculo com
// gradiente river), não o mesmo ícone, sem necessidade de trocar só por
// isso.
const cards: InfoCard[] = [
  {
    title: "Objetivo",
    text: "Centralizar em um só lugar os artistas da cidade, facilitando que população, empresas e poder público encontrem talentos locais.",
    icon: Target,
  },
  {
    title: "Como funciona",
    text: "Artistas se cadastram, a equipe responsável analisa e aprova, e os perfis ficam disponíveis para busca, mapa e oportunidades.",
    icon: Workflow,
  },
  {
    title: "Próximos passos",
    text: "Este é um protótipo. A versão final pode incluir banco de dados, login de artistas, integração com mapas reais e relatórios.",
    icon: Rocket,
  },
];

// Server Component puro, sem estado (card VSD26-15) -- página 100% estática.
export default function SobrePage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              Proposta
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Sobre o Projeto
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Arte Piracicaba é uma solução sugerida para apresentação à
              Prefeitura de Piracicaba. Não há vínculo ou apoio oficial até o
              momento.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-6 md:grid-cols-3">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-3xl border border-border bg-card p-6 shadow-soft"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-river text-white">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 font-heading text-xl font-bold text-foreground">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-base text-muted-foreground">
                    {card.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/artistas"
              className="flex h-12 items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              Experimentar a busca
            </Link>
            <Link
              href="/contato"
              className="flex h-12 items-center justify-center rounded-full border border-border bg-white px-7 text-base font-semibold text-foreground transition-colors hover:bg-secondary/60"
            >
              Falar com a equipe
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
