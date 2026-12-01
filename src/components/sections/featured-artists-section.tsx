import Image from "next/image";
import Link from "next/link";
import { featuredArtists } from "@/data/artists";

export function FeaturedArtistsSection() {
  return (
    <section className="bg-secondary/50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-4xl font-bold text-foreground">
              Talentos em destaque
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="text-accent">●</span> Dados fictícios —
              protótipo para demonstração
            </p>
          </div>

          <Link
            href="/artistas"
            className="flex h-10 items-center justify-center rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            Ver todos
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredArtists
            .filter((artist) => artist.featuredOnHome)
            .map((artist) => (
              <div
                key={artist.slug}
                className="group overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
              >
                <div className="relative aspect-[4/3]">
                  <Image
                    src={artist.image}
                    alt={artist.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
                    {artist.category}
                  </span>
                </div>

                <div className="p-5">
                  <p className="font-heading text-lg font-bold text-foreground">
                    {artist.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {artist.neighborhood ?? "Piracicaba"}
                  </p>
                  <p className="mt-3 text-sm text-foreground/80">
                    {artist.bio}
                  </p>

                  <Link
                    href={`/artistas/${artist.slug}`}
                    className="mt-4 flex h-10 w-full items-center justify-center rounded-full border border-border text-sm font-semibold text-foreground transition-colors group-hover:bg-primary group-hover:text-white"
                  >
                    Ver Perfil
                  </Link>
                </div>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
