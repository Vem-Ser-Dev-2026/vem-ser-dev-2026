import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AtSign,
  Calendar,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArtistPhoto } from "@/components/artist-photo";
import { ContactCta } from "@/components/contact-cta";
import { ShareProfileButton } from "@/components/share-profile-button";
import { VideoPreview } from "@/components/video-preview";
import type { Artist } from "@/data/artists";
import { getArtistaPublicoBySlug } from "@/lib/supabase/artistas-publicos";

type ArtistPageProps = {
  params: Promise<{ slug: string }>;
};

// Busca o artista real no Supabase em runtime -- mesma solução de
// admin/(protected)/layout.tsx pra driblar o bloqueio do Cache Components.
export const instant = false;

export async function generateMetadata({
  params,
}: ArtistPageProps): Promise<Metadata> {
  const { slug } = await params;
  const artist = await getArtistaPublicoBySlug(slug);
  if (!artist) return {};
  return {
    title: `${artist.name} | Arte Piracicaba`,
    description: artist.bio,
  };
}

function portfolioSlots(artist: Artist): (string | null)[] {
  if (artist.portfolioImages.length > 0) return artist.portfolioImages;
  return [null, null, null, null];
}

/**
 * `email` nunca vem preenchido pra artista real (é a credencial de login,
 * privada — ver src/lib/supabase/artistas-publicos.ts). `ContactCta` cai
 * pra `mailto:` vazio quando não há telefone nem e-mail, o que gera um link
 * quebrado -- aqui, sem telefone, usa o Instagram como contato alternativo
 * antes de recorrer ao e-mail (que na prática nunca existe hoje).
 */
function PrimaryContactAction({
  artist,
  className,
}: {
  artist: Artist;
  className: string;
}) {
  if (artist.phone || artist.email) {
    return (
      <ContactCta artist={artist} className={className}>
        Entrar em contato
      </ContactCta>
    );
  }
  if (artist.instagram) {
    return (
      <a
        href={`https://instagram.com/${artist.instagram}`}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        Entrar em contato
      </a>
    );
  }
  return null;
}

const contactButtonClassName =
  "flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-glow transition-transform hover:-translate-y-0.5";

const shareButtonClassName =
  "flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-white px-7 text-base font-semibold text-foreground transition-colors hover:bg-secondary/60";

/**
 * `ArtistProfilePage` só monta o shell (header/footer, sem dado nenhum); o
 * conteúdo real fica em `ArtistProfileContent`, um Server Component
 * assíncrono à parte, dentro de `Suspense`. Achado via logs do Vercel
 * (VSD26-43): com `cacheComponents: true`, `instant = false` não desliga a
 * tentativa de prerender da rota (só suprime o erro de validação de
 * navegação instantânea -- ver nextjs.org/docs/messages/instant-unrendered-segment).
 * Sem um limite `Suspense`, essa tentativa aborta o `fetch()` pro Supabase no
 * meio do caminho, e em produção isso podia derrubar a página inteira pra
 * alguns visitantes.
 */
export default function ArtistProfilePage({ params }: ArtistPageProps) {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <Suspense fallback={<ArtistProfileFallback />}>
          <ArtistProfileContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

function ArtistProfileFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">
      Carregando perfil…
    </div>
  );
}

async function ArtistProfileContent({ params }: ArtistPageProps) {
  const { slug } = await params;
  const artist = await getArtistaPublicoBySlug(slug);

  if (!artist) {
    notFound();
  }

  return (
    <>
        <div className="relative h-56 bg-gradient-river sm:h-72">
          <Link
            href="/artistas"
            className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-card/90 px-4 py-2 text-sm font-semibold text-foreground backdrop-blur"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Voltar
          </Link>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative z-10 -mt-24 flex flex-col gap-6 sm:flex-row sm:items-end">
            <div className="relative h-44 w-44 flex-shrink-0 overflow-hidden rounded-[2rem] border-4 border-card shadow-lift">
              <ArtistPhoto
                image={artist.image}
                alt={artist.name}
                sizes="176px"
                priority
              />
            </div>

            <div className="flex flex-1 flex-wrap items-end justify-between gap-6 pb-2">
              <div>
                <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                  {artist.category}
                </span>
                <h1 className="mt-3 font-heading text-3xl font-bold text-foreground sm:text-4xl">
                  {artist.name}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {artist.neighborhood}, Piracicaba – SP
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <PrimaryContactAction
                  artist={artist}
                  className={contactButtonClassName}
                />
                <ShareProfileButton
                  artistName={artist.name}
                  className={shareButtonClassName}
                />
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-8 pb-20 lg:grid-cols-[1fr_360px]">
            <div className="space-y-8 rounded-3xl border border-border bg-card p-7 shadow-soft">
              <section>
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Sobre
                </h2>
                <p className="mt-3 text-base leading-relaxed text-foreground/80">
                  {artist.bioLong ?? artist.bio}
                </p>
              </section>

              {artist.specialties.length > 0 && (
                <section>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Especialidades
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {artist.specialties.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-secondary px-4 py-1.5 text-sm font-medium text-secondary-foreground"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {artist.services.length > 0 && (
                <section>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Serviços
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {artist.services.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-foreground"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Portfólio
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 [grid-auto-rows:120px] sm:[grid-auto-rows:150px] md:grid-cols-3">
                  {portfolioSlots(artist).map((image, index) => (
                    <div
                      key={index}
                      className={`relative overflow-hidden rounded-2xl ${
                        index === 0 ? "col-span-2 row-span-2" : ""
                      }`}
                    >
                      <ArtistPhoto
                        image={image}
                        alt={`Trabalho de ${artist.name} ${index + 1}`}
                        sizes="(max-width: 768px) 50vw, 33vw"
                        iconClassName="h-6 w-6"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Vídeo
                </p>
                <div className="mt-3">
                  <VideoPreview
                    artistName={artist.name}
                    videoUrl={artist.videoUrl}
                  />
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-border bg-card p-7 shadow-soft">
              <h2 className="font-heading text-lg font-bold text-foreground">
                Contato
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-foreground/90">
                {artist.email && (
                  <li className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" aria-hidden />
                    {artist.email}
                  </li>
                )}
                {artist.phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" aria-hidden />
                    {artist.phone}
                  </li>
                )}
                {artist.instagram && (
                  <li className="flex items-center gap-3">
                    <AtSign className="h-4 w-4 text-muted-foreground" aria-hidden />
                    @{artist.instagram}
                  </li>
                )}
                {artist.availability && (
                  <li className="flex items-center gap-3">
                    <Calendar
                      className="h-4 w-4 text-muted-foreground"
                      aria-hidden
                    />
                    {artist.availability}
                  </li>
                )}
              </ul>

              <PrimaryContactAction
                artist={artist}
                className={`mt-6 w-full ${contactButtonClassName}`}
              />
            </aside>
          </div>
        </div>
    </>
  );
}
