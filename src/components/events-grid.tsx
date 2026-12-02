import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import type { EventItem } from "@/data/events";
import { EventCover } from "@/components/event-cover";

type EventsGridProps = {
  events: EventItem[];
};

/**
 * Grid de cards de `/eventos`. Sem filtro de categoria nesta rota — diferente
 * de /artistas e /mapa, é intencional (ver critério de aceite do VSD26-14).
 * Componente de servidor: nenhum estado/interatividade client-side aqui.
 */
export function EventsGrid({ events }: EventsGridProps) {
  return (
    <section className="bg-background py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.slug} event={event} />
          ))}
        </div>
      </div>
    </section>
  );
}

function EventCard({ event }: { event: EventItem }) {
  return (
    <div className="group overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="relative aspect-[4/3]">
        <EventCover
          image={event.image}
          alt={event.title}
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">
          {event.type}
        </span>
      </div>

      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {event.category}
        </p>
        <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
          {event.title}
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" aria-hidden />
          {event.date}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {event.location}
        </p>
        <p className="mt-3 line-clamp-2 text-sm text-foreground/80">
          {event.description}
        </p>

        <Link
          href={`/eventos/${event.slug}`}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-full bg-secondary text-sm font-semibold text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
        >
          Ver oportunidade
        </Link>
      </div>
    </div>
  );
}
