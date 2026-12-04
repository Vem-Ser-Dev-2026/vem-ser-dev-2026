"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { MapPin, Search, SlidersHorizontal } from "lucide-react";
import type { ArtistSummary } from "@/data/artists";
import { ArtistPhoto } from "@/components/artist-photo";
import {
  ALL_CATEGORIES_LABEL,
  ALL_NEIGHBORHOODS_LABEL,
  ALL_SERVICE_TYPES_LABEL,
  ARTIST_SERVICE_TYPES,
} from "@/data/filters";

type ArtistsBrowserProps = {
  artists: ArtistSummary[];
  /** Nomes reais de `categoria`/`bairro` (ver `listCategoriaNomes`/
   * `listBairroNomes`) -- ao contrário de `ARTIST_SERVICE_TYPES` (texto
   * livre, sem tabela própria), refletem o que o admin cadastra. */
  categories: string[];
  neighborhoods: string[];
};

/**
 * Único trecho client-side da tela /artistas: busca por nome + filtros de
 * categoria/bairro/tipo de serviço (todos combináveis, AND), contador de
 * resultados e grid de cards. Recebe a lista completa de artistas como prop
 * (Server Component pai cuida da carga dos dados).
 */
export function ArtistsBrowser({
  artists,
  categories,
  neighborhoods,
}: ArtistsBrowserProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES_LABEL);
  const [neighborhood, setNeighborhood] = useState<string>(
    ALL_NEIGHBORHOODS_LABEL,
  );
  const [serviceType, setServiceType] = useState<string>(
    ALL_SERVICE_TYPES_LABEL,
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return artists.filter((artist) => {
      const matchesSearch = term === "" || artist.name.toLowerCase().includes(term);
      const matchesCategory =
        category === ALL_CATEGORIES_LABEL || artist.category === category;
      const matchesNeighborhood =
        neighborhood === ALL_NEIGHBORHOODS_LABEL ||
        artist.neighborhood === neighborhood;
      const matchesService =
        serviceType === ALL_SERVICE_TYPES_LABEL ||
        artist.services.includes(serviceType);
      return (
        matchesSearch && matchesCategory && matchesNeighborhood && matchesService
      );
    });
  }, [artists, search, category, neighborhood, serviceType]);

  return (
    <>
      <section className="bg-sky pb-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Digite o nome do artista..."
              aria-label="Buscar artista pelo nome"
              className="shadow-search h-14 w-full rounded-full border border-border bg-white pl-14 pr-6 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>
      </section>

      <section className="bg-background py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <SlidersHorizontal className="h-5 w-5" aria-hidden />
              Filtros
            </h2>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Categoria
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[ALL_CATEGORIES_LABEL, ...categories].map((option) => (
                <FilterChip
                  key={option}
                  active={category === option}
                  onClick={() => setCategory(option)}
                >
                  {option}
                </FilterChip>
              ))}
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-[240px_1fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Localização
                </p>
                <select
                  value={neighborhood}
                  onChange={(event) => setNeighborhood(event.target.value)}
                  aria-label="Filtrar por localização"
                  className="mt-3 h-10 w-full rounded-full border border-border bg-secondary/40 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value={ALL_NEIGHBORHOODS_LABEL}>
                    {ALL_NEIGHBORHOODS_LABEL}
                  </option>
                  {neighborhoods.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tipo de serviço
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[ALL_SERVICE_TYPES_LABEL, ...ARTIST_SERVICE_TYPES].map(
                    (option) => (
                      <FilterChip
                        key={option}
                        active={serviceType === option}
                        onClick={() => setServiceType(option)}
                      >
                        {option}
                      </FilterChip>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            {filtered.length === 1
              ? "1 artista encontrado"
              : `${filtered.length} artistas encontrados`}
          </p>

          {filtered.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
              Nenhum artista com esses filtros.
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((artist) => (
                <ArtistCard key={artist.slug} artist={artist} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "border border-border bg-white text-muted-foreground hover:border-primary hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function ArtistCard({ artist }: { artist: ArtistSummary }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="relative aspect-[4/3]">
        <ArtistPhoto
          image={artist.image}
          alt={artist.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        <span className="absolute left-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
          {artist.category}
        </span>
      </div>

      <div className="p-5">
        <h3 className="font-heading text-lg font-bold text-foreground">
          {artist.name}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {artist.neighborhood}
        </p>
        <p className="mt-3 text-sm text-foreground/80">{artist.bio}</p>

        <Link
          href={`/artistas/${artist.slug}`}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-full bg-secondary text-sm font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Ver Perfil
        </Link>
      </div>
    </div>
  );
}
