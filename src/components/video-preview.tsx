"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";

type VideoPreviewProps = {
  artistName: string;
};

/**
 * Player de "Vídeo de apresentação" do perfil. Clicar abre um modal real
 * (estado React, fecha com Esc, clique no fundo ou no X).
 *
 * REIMPLEMENT: não há asset de vídeo real disponível para os artistas
 * deste protótipo. Em vez de usar um vídeo de stock genérico (risco de
 * licenciamento/dependência externa para um protótipo descartável), o modal
 * mantém um elemento `<video>` (sem `src` funcional) e exibe a mensagem
 * "Vídeo de demonstração não disponível neste protótipo." — mesma intenção
 * do Golden Master (ilustrar que existe um vídeo), interação de abrir/fechar
 * é real.
 */
export function VideoPreview({ artistName }: VideoPreviewProps) {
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

            <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl bg-ink px-6 text-center">
              {/* Elemento <video> real, sem src funcional neste protótipo. */}
              <video controls className="hidden" aria-hidden>
                <track kind="captions" />
              </video>
              <p className="max-w-sm text-sm text-ink-foreground/80">
                Vídeo de demonstração não disponível neste protótipo.
              </p>
            </div>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Vídeo de apresentação — {artistName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
