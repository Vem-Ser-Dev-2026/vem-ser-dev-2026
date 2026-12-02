"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveSobreIcon } from "@/lib/sobre-icons";

type SobreCard = {
  card_id: number;
  titulo: string;
  texto: string;
  icone: string;
  ordem: number;
};

async function fetchSobreCards(): Promise<SobreCard[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("sobre_card")
    .select("card_id, titulo, texto, icone, ordem")
    .order("ordem")
    .returns<SobreCard[]>();

  if (error) {
    console.error("Erro ao carregar cards de /sobre:", error);
    return null;
  }
  return data ?? [];
}

// Antes: `src/app/sobre/page.tsx` era um Server Component puro, sem estado,
// com os 3 cards hardcoded direto no array `cards` (card VSD26-15
// original). Agora os cards vêm de public.sobre_card, editável pelo admin
// sem precisar de deploy. Esta parte precisou virar Client Component
// (único jeito de usar o client Supabase do navegador, que é o único
// client Supabase do app) -- por isso foi extraída da page.tsx, que
// continua um Server Component só para preservar o `export const
// metadata` (título da aba), que um Client Component não pode exportar.
// O restante do markup (hero, CTAs, layout) é idêntico ao Golden Master.
export function SobreContent() {
  const [cards, setCards] = useState<SobreCard[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function run() {
      const data = await fetchSobreCards();
      if (!active) return;
      if (data === null) {
        setError(true);
        return;
      }
      setCards(data);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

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
          {error ? (
            <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
              Não foi possível carregar o conteúdo desta página agora.
            </p>
          ) : cards === null ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {cards.map((card) => {
                const Icon = resolveSobreIcon(card.icone);
                return (
                  <div
                    key={card.card_id}
                    className="rounded-3xl border border-border bg-card p-6 shadow-soft"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-river text-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h2 className="mt-4 font-heading text-xl font-bold text-foreground">
                      {card.titulo}
                    </h2>
                    <p className="mt-2 text-base text-muted-foreground">
                      {card.texto}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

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
