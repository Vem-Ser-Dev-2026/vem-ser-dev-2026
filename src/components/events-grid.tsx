import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { EventCover } from "@/components/event-cover";

/**
 * Formato já normalizado para exibição pública, independente da fonte
 * (antes `src/data/events.ts`, agora `public.evento` via Supabase --
 * VSD26-XX). `category` é `null` quando o evento não tem `categoria_id`
 * preenchido no banco (campo opcional, diferente do mock que sempre trazia
 * uma categoria).
 */
export type EventItem = {
  slug: string;
  type: string;
  category: string | null;
  title: string;
  date: string;
  location: string;
  description: string;
  requirements: string[];
  image: string | null;
};

type EventsGridProps = {
  events: EventItem[];
};

/**
 * Grid de cards de `/eventos`. Sem filtro de categoria nesta rota -- mesmo
 * critério de aceite de sempre (VSD26-14), agora sobre dados reais.
 * Componente sem estado -- quem busca os dados é a página que o usa.
 */
export function EventsGrid({ events }: EventsGridProps) {
  return (
    <section className="bg-background py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {events.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nenhuma oportunidade publicada no momento.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.slug} event={event} />
            ))}
          </div>
        )}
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
        {event.category && (
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {event.category}
          </p>
        )}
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
