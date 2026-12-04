import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, MapPin } from "lucide-react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventCover } from "@/components/event-cover";
import { InterestButton } from "@/components/interest-button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { EventItem } from "@/components/events-grid";

type EventPageProps = {
  params: Promise<{ slug: string }>;
};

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

// Busca o evento real no Supabase em runtime -- mesma solução já usada em
// admin/(protected)/layout.tsx e /artistas/[slug] pra driblar o bloqueio do
// Cache Components quando a rota não dá pra pré-renderizar.
export const instant = false;

async function fetchEvento(slug: string): Promise<EventItem | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("evento")
    .select(
      "slug, titulo, tipo, data_exibicao, local, descricao, requisitos, imagem_path, categoria(nome)",
    )
    .eq("slug", slug)
    .eq("publicado", true)
    .maybeSingle()
    .returns<EventoRow>();

  if (error) {
    console.error("Erro ao carregar evento:", error);
    return null;
  }
  if (!data) return null;

  const image = data.imagem_path
    ? supabase.storage.from("eventos").getPublicUrl(data.imagem_path).data
        .publicUrl
    : null;

  return {
    slug: data.slug,
    type: data.tipo,
    category: data.categoria?.nome ?? null,
    title: data.titulo,
    date: data.data_exibicao,
    location: data.local,
    description: data.descricao,
    requirements: data.requisitos ?? [],
    image,
  };
}

export async function generateMetadata({
  params,
}: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchEvento(slug);
  if (!event) return {};
  return {
    title: `${event.title} | Arte Piracicaba`,
    description: event.description,
  };
}

/**
 * `EventPage` só monta o shell (header/footer); o conteúdo real fica em
 * `EventContent`, Server Component assíncrono à parte, dentro de `Suspense`.
 * Achado via logs do Vercel (VSD26-43): com `cacheComponents: true`,
 * `instant = false` não desliga a tentativa de prerender da rota (só
 * suprime o erro de validação de navegação instantânea -- ver
 * nextjs.org/docs/messages/instant-unrendered-segment). Sem um limite
 * `Suspense`, essa tentativa aborta o `fetch()` pro Supabase no meio do
 * caminho, e em produção isso podia derrubar a página inteira pra alguns
 * visitantes.
 */
export default function EventPage({ params }: EventPageProps) {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <Suspense fallback={<EventFallback />}>
          <EventContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

function EventFallback() {
  return (
    <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-20 text-sm text-muted-foreground">
      Carregando oportunidade…
    </div>
  );
}

async function EventContent({ params }: EventPageProps) {
  const { slug } = await params;
  const event = await fetchEvento(slug);

  return (
        <div className="mx-auto max-w-5xl px-4 py-10">
          <Link
            href="/eventos"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Todas as oportunidades
          </Link>

          {!event ? (
            <p className="mt-10 text-sm text-muted-foreground">
              Oportunidade não encontrada.
            </p>
          ) : (
            <>
              <div className="relative mt-6 aspect-[21/9] w-full overflow-hidden rounded-[2rem] border border-border shadow-lift">
                <EventCover
                  image={event.image}
                  alt={event.title}
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  priority
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">
                  {event.type}
                </span>
                {event.category && (
                  <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                    {event.category}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-heading text-3xl font-bold text-foreground sm:text-4xl">
                {event.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" aria-hidden />
                  {event.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {event.location}
                </span>
              </div>

              <p className="mt-6 text-base leading-relaxed text-foreground/80">
                {event.description}
              </p>

              {event.requirements.length > 0 ? (
                <ul className="mt-6 space-y-2.5">
                  {event.requirements.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-foreground/90"
                    >
                      <CheckCircle2
                        className="h-4 w-4 flex-shrink-0 text-green-600"
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}

              <InterestButton className="mt-8" />
            </>
          )}
        </div>
  );
}
