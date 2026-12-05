"use client";

import { useMemo, useState } from "react";
import L from "leaflet";
import Link from "next/link";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { ArtistSummary } from "@/data/artists";

type LeafletMapProps = {
  artists: ArtistSummary[];
};

/** Centro de Piracicaba -- enquadra os 8 bairros com coordenada cadastrada
 * (ver `supabase/migrations/0010_bairro_coordenadas.sql`) num único zoom
 * fixo, sem precisar recalcular bounds a cada filtro de categoria. */
const PIRACICABA_CENTER: [number, number] = [-22.7253, -47.6492];
const DEFAULT_ZOOM = 13;

/** ~200m no máximo -- afasta artistas do mesmo bairro o suficiente pra não
 * empilhar os pinos, sem sair da área do bairro. Determinístico (hash do
 * slug): mesmo artista sempre cai no mesmo ponto entre renders/filtros. */
const MAX_JITTER_DEGREES = 0.0018;

function hashToUnit(text: string, seed: number): number {
  let hash = seed;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 2654435761) >>> 0;
  }
  return hash / 4294967296;
}

function jitter(slug: string, seed: number): number {
  return (hashToUnit(slug, seed) * 2 - 1) * MAX_JITTER_DEGREES;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Classes CSS (ver `.artist-marker-avatar*` em `globals.css`) em vez de
 * `style` inline -- principalmente pra tirar o `box-shadow` de todo
 * marcador não-selecionado. Com até 27 marcadores montados ao mesmo tempo,
 * cada `box-shadow` promove uma camada de composição própria; investigação
 * do VSD26-43 (crash só em Android real, nunca em desktop/emulação)
 * apontou pressão de composição/GPU como hipótese mais provável. Só o
 * marcador selecionado (no máximo 1 por vez) ainda recebe sombra/anel.
 */
function buildAvatarIcon(artist: ArtistSummary, selected: boolean): L.DivIcon {
  const size = selected ? 56 : 44;
  const sizeClass = selected
    ? "artist-marker-avatar--lg"
    : "artist-marker-avatar--sm";
  const selectedClass = selected ? "artist-marker-avatar--selected" : "";
  const inner = artist.image
    ? `<img src="${escapeAttr(artist.image)}" alt="" />`
    : `<div class="artist-marker-avatar-fallback" style="font-size:${Math.round(
        size * 0.4,
      )}px;">${escapeAttr((artist.name[0] ?? "?").toUpperCase())}</div>`;

  return L.divIcon({
    html: `<div class="artist-marker-avatar ${sizeClass} ${selectedClass}">${inner}</div>`,
    className: "artist-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

/**
 * Mapa real (Leaflet + tiles OpenStreetMap), carregado só no cliente via
 * `next/dynamic` em `cultural-map.tsx` (Leaflet usa `window`/`document` no
 * import, incompatível com SSR). Cada artista é posicionado no centroide do
 * bairro + um jitter determinístico, pra não empilhar pinos de artistas do
 * mesmo bairro. Clicar no marcador abre um popup nativo do Leaflet (nome,
 * categoria, bairro e link pro perfil) ancorado no próprio pino.
 *
 * Leaflet + OpenStreetMap em vez de Google Maps: decisão deliberada (ver
 * `supabase/README.md`, seção "Mapa Cultural") -- Google Maps exige API key
 * presa a um projeto Google Cloud com billing habilitado, mesmo dentro da
 * cota gratuita, e este protótipo vai ser entregue pra Prefeitura de
 * Piracicaba, que herdaria essa conta/custo só pra o mapa continuar no ar.
 * OSM não pede key nem conta, só a atribuição no `TileLayer` abaixo (licença
 * ODbL). Reavaliar só se precisar de algo que o OSM não oferece (Street
 * View, satélite, branding Google exigido por quem for usar o sistema).
 */
export function LeafletMap({ artists }: LeafletMapProps) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const points = useMemo(
    () =>
      artists
        .filter(
          (artist): artist is ArtistSummary & { latitude: number; longitude: number } =>
            artist.latitude !== null && artist.longitude !== null,
        )
        .map((artist) => ({
          artist,
          position: [
            artist.latitude + jitter(artist.slug, 1),
            artist.longitude + jitter(artist.slug, 2),
          ] as [number, number],
        })),
    [artists],
  );

  return (
    <MapContainer
      center={PIRACICABA_CENTER}
      zoom={DEFAULT_ZOOM}
      scrollWheelZoom={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map(({ artist, position }) => (
        <Marker
          key={artist.slug}
          position={position}
          icon={buildAvatarIcon(artist, artist.slug === selectedSlug)}
          alt={`Ver ${artist.name}, ${artist.neighborhood}`}
          eventHandlers={{
            click: () => setSelectedSlug(artist.slug),
            popupclose: () =>
              setSelectedSlug((current) =>
                current === artist.slug ? null : current,
              ),
          }}
        >
          <Popup minWidth={220} maxWidth={260}>
            <p className="font-heading text-sm font-bold text-foreground">
              {artist.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {artist.category} · {artist.neighborhood}
            </p>
            {artist.bio ? (
              <p className="mt-2 line-clamp-3 text-xs text-foreground/80">
                {artist.bio}
              </p>
            ) : null}
            {artist.specialties.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {artist.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground"
                  >
                    {specialty}
                  </span>
                ))}
              </div>
            ) : null}
            <Link
              href={`/artistas/${artist.slug}`}
              className="map-popup-cta mt-3 flex h-8 w-full items-center justify-center rounded-full bg-primary text-xs font-semibold transition-colors hover:opacity-90"
            >
              Ver perfil
            </Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
