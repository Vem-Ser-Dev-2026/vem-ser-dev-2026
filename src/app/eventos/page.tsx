import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventsGrid } from "@/components/events-grid";
import { FictionalDataBadge } from "@/components/fictional-data-badge";
import { events } from "@/data/events";

export const metadata: Metadata = {
  title: "Eventos e Oportunidades | Arte Piracicaba",
  description: "Chamadas e contratações para artistas locais.",
};

export default function EventosPage() {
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
            <FictionalDataBadge className="mt-6" />
          </div>
        </section>

        <EventsGrid events={events} />
      </main>
      <SiteFooter />
    </>
  );
}
