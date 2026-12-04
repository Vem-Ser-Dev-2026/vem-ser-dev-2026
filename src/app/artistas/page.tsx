import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArtistsBrowser } from "@/components/artists-browser";
import { toArtistSummary } from "@/data/artists";
import {
  listArtistasPublicos,
  listBairroNomes,
  listCategoriaNomes,
} from "@/lib/supabase/artistas-publicos";

export const metadata: Metadata = {
  title: "Encontre um Artista | Arte Piracicaba",
  description:
    "Filtre por categoria, região e tipo de serviço para encontrar artistas e talentos culturais de Piracicaba.",
};

// Busca artistas reais no Supabase em runtime -- com Cache Components isso
// bloqueia o prerender estático a menos que a rota vire dinâmica (mesma
// solução já usada em admin/(protected)/layout.tsx).
export const instant = false;

export default async function ArtistasPage() {
  const [artists, categories, neighborhoods] = await Promise.all([
    listArtistasPublicos(),
    listCategoriaNomes(),
    listBairroNomes(),
  ]);

  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              Busca
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Encontre um Artista
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Filtre por categoria, região e tipo de serviço.
            </p>
          </div>
        </section>

        <ArtistsBrowser
          artists={artists.map(toArtistSummary)}
          categories={categories}
          neighborhoods={neighborhoods}
        />
      </main>
      <SiteFooter />
    </>
  );
}
