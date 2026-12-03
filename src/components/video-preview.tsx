"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { isSafeHttpUrl } from "@/lib/safe-url";

type VideoPreviewProps = {
  artistName: string;
  /** `artista.video_url` (texto livre do /cadastro) -- ausente/`null`/URL
   * insegura cai no placeholder "não disponível" de sempre. */
  videoUrl?: string | null;
};

/**
 * Converte uma URL de "página de vídeo" do YouTube/Vimeo pro formato de
 * embed (`<iframe>`) -- o campo `video_url` do /cadastro é texto livre, o
 * artista normalmente cola o link que vê na barra de endereço
 * (`youtube.com/watch?v=...`, `youtu.be/...`, `vimeo.com/...`), que não
 * funciona direto como `src` de iframe. Só reconhece esses dois domínios
 * (lista fechada) -- qualquer outra URL seria um embed de origem arbitrária
 * dentro do perfil público, então vira link externo em vez de iframe (ver
 * `renderVideo` abaixo).
 */
function toEmbedUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = url.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === "youtu.be") {
    const id = url.pathname.replace(/^\//, "");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === "vimeo.com") {
    const id = url.pathname.replace(/^\//, "");
    return /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}

/**
 * Player de "Vídeo de apresentação" do perfil. Clicar abre um modal real
 * (estado React, fecha com Esc, clique no fundo ou no X).
 *
 * Quando `videoUrl` resolve pra um embed do YouTube/Vimeo (`toEmbedUrl`), o
 * modal toca o vídeo de verdade num `<iframe>`. Quando é uma URL segura
 * (http/https) mas de outro domínio, mostra um link externo em vez de
 * incorporar uma origem arbitrária. Sem `videoUrl` (ou com uma URL insegura,
 * ex. `javascript:`), cai no mesmo placeholder "Vídeo de demonstração não
 * disponível" de antes -- mesma intenção do Golden Master.
 */
export function VideoPreview({ artistName, videoUrl }: VideoPreviewProps) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Gestão de foco: ao abrir, guarda o elemento focado (o botão que abriu o
  // modal) e move o foco para o botão de fechar; ao fechar, devolve o foco
  // para o elemento guardado.
  useEffect(() => {
    if (open) {
      previouslyFocusedRef.current =
        document.activeElement as HTMLElement | null;
      closeButtonRef.current?.focus();
    } else {
      previouslyFocusedRef.current?.focus();
    }
  }, [open]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl bg-ink"
      >
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-transform group-hover:scale-105">
          <Play className="h-7 w-7" fill="currentColor" aria-hidden />
        </span>
      </button>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Vídeo de apresentação
      </p>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vídeo de apresentação de ${artistName}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Fechar vídeo"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/80 backdrop-blur-sm"
          />

          <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-card p-6 shadow-lift">
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Fechar"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-secondary"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>

            {renderVideo(videoUrl, artistName)}

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Vídeo de apresentação — {artistName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function renderVideo(videoUrl: string | null | undefined, artistName: string) {
  if (!videoUrl || !isSafeHttpUrl(videoUrl)) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl bg-ink px-6 text-center">
        {/* Elemento <video> real, sem src funcional quando não há video_url. */}
        <video controls className="hidden" aria-hidden>
          <track kind="captions" />
        </video>
        <p className="max-w-sm text-sm text-ink-foreground/80">
          Vídeo de demonstração não disponível neste protótipo.
        </p>
      </div>
    );
  }

  const embedUrl = toEmbedUrl(videoUrl);
  if (embedUrl) {
    return (
      <iframe
        src={embedUrl}
        title={`Vídeo de apresentação de ${artistName}`}
        className="aspect-video w-full rounded-2xl"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  // URL segura (http/https), mas de um domínio fora da lista reconhecida de
  // embed (YouTube/Vimeo) -- link externo em vez de <iframe> de origem
  // arbitrária dentro do perfil público.
  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl bg-ink px-6 text-center">
      <p className="max-w-sm text-sm text-ink-foreground/80">
        Este vídeo está hospedado fora do YouTube/Vimeo.
      </p>
      <a
        href={videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-full bg-white/15 px-5 py-2 text-sm font-semibold text-white backdrop-blur hover:bg-white/25"
      >
        Abrir vídeo em uma nova aba
      </a>
    </div>
  );
}
