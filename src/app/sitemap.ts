import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { artists } from "@/data/artists";
import { events } from "@/data/events";

const STATIC_ROUTES = [
  "",
  "/artistas",
  "/mapa",
  "/cadastro",
  "/eventos",
  "/sobre",
  "/contato",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const artistEntries: MetadataRoute.Sitemap = artists.map((artist) => ({
    url: `${SITE_URL}/artistas/${artist.slug}`,
  }));

  const eventEntries: MetadataRoute.Sitemap = events.map((event) => ({
    url: `${SITE_URL}/eventos/${event.slug}`,
  }));

  return [...staticEntries, ...artistEntries, ...eventEntries];
}
