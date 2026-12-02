import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { listArtistasPublicos } from "@/lib/supabase/artistas-publicos";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const STATIC_ROUTES = [
  "",
  "/artistas",
  "/mapa",
  "/cadastro",
  "/eventos",
  "/sobre",
  "/contato",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const artists = await listArtistasPublicos();
  const artistEntries: MetadataRoute.Sitemap = artists.map((artist) => ({
    url: `${SITE_URL}/artistas/${artist.slug}`,
  }));

  const { data: eventos } = await getSupabaseBrowserClient()
    .from("evento")
    .select("slug")
    .eq("publicado", true);
  const eventEntries: MetadataRoute.Sitemap = (eventos ?? []).map((event) => ({
    url: `${SITE_URL}/eventos/${event.slug}`,
  }));

  return [...staticEntries, ...artistEntries, ...eventEntries];
}
