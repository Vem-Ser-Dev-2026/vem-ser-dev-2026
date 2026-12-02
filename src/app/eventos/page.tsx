"use client";

import { useEffect, useState } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventsGrid, type EventItem } from "@/components/events-grid";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type EventoRow = {
  slug: string;
  titulo: string;
  tipo: string;
  data_exibicao: string;
  local: string;
  descricao: string;
  requisitos: string[];
  imagem_path: string | null;
  categoria: { nome: string } | null;
};

function toEventItem(
  supabase: ReturnType<typeof getSupabaseBrowserClient>,
  row: EventoRow,
): EventItem {
  const image = row.imagem_path
    ? supabase.storage.from("eventos").getPublicUrl(row.imagem_path).data
        .publicUrl
    : null;

  return {
    slug: row.slug,
    type: row.tipo,
    category: row.categoria?.nome ?? null,
    title: row.titulo,
    date: row.data_exibicao,
    location: row.local,
    description: row.descricao,
    requirements: row.requisitos ?? [],
    image,
  };
}

/**
 * Antes Server Component estático gerado a partir do mock (`src/data/events.ts`).
 * Agora busca `public.evento` no Supabase em tempo de execução (VSD26-XX) --
 * só o que está `publicado = true` (RLS já restringe isso para visitante
 * anônimo/comum; o filtro explícito aqui é só pra clareza da query).
 */
export default function EventosPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: queryError } = await supabase
          .from("evento")
          .select(
            "slug, titulo, tipo, data_exibicao, local, descricao, requisitos, imagem_path, categoria(nome)",
          )
          .eq("publicado", true)
          .order("criado_em", { ascending: false })
          .returns<EventoRow[]>();

        if (queryError) {
          console.error("Erro ao carregar eventos:", queryError);
          if (active) setError(true);
          return;
        }

        if (active) {
          setEvents((data ?? []).map((row) => toEventItem(supabase, row)));
        }
      } catch (err) {
        console.error("Erro inesperado ao carregar eventos:", err);
        if (active) setError(true);
      }
    }

    load();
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
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              OPORTUNIDADES
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Eventos e Oportunidades
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Chamadas e contratações para artistas locais.
            </p>
          </div>
        </section>

        {error ? (
          <section className="bg-background py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
                Não foi possível carregar as oportunidades agora.
              </p>
            </div>
          </section>
        ) : events === null ? (
          <section className="bg-background py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <p className="text-sm text-muted-foreground">Carregando...</p>
            </div>
          </section>
        ) : (
          <EventsGrid events={events} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
