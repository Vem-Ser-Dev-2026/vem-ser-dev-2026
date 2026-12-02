import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, MapPin } from "lucide-react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventCover } from "@/components/event-cover";
import { FictionalDataBadge } from "@/components/fictional-data-badge";
import { InterestButton } from "@/components/interest-button";
import { events } from "@/data/events";

type EventPageProps = {
  params: Promise<{ slug: string }>;
};

/**
 * Páginas estáticas geradas a partir dos slugs em `events.ts` — mesmo padrão
 * de `/artistas/[slug]` (tudo é dado local nesta fase do projeto, sem
 * Supabase ainda).
 */
export function generateStaticParams() {
  return events.map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({
  params,
}: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = events.find((item) => item.slug === slug);
  if (!event) return {};
  return {
    title: `${event.title} | Arte Piracicaba`,
    description: event.description,
  };
}

export default async function EventPage({ params }: EventPageProps) {
  const { slug } = await params;
  const event = events.find((item) => item.slug === slug);

  if (!event) {
    notFound();
  }

  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-5xl px-4 py-10">
          <Link
            href="/eventos"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Todas as oportunidades
          </Link>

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
            <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
              {event.category}
            </span>
            <FictionalDataBadge />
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
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
