import Image from "next/image";
import { ImageOff } from "lucide-react";

type EventCoverProps = {
  image: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  iconClassName?: string;
};

/**
 * Preenche o container `relative` do pai (via `fill`, como `next/image`).
 * Mesmo padrão de `ArtistPhoto`: quando `image` é `null` (nenhum asset de
 * capa disponível para este evento), renderiza um placeholder visual
 * (gradiente da marca + ícone) no lugar da foto. Ver nota REIMPLEMENT em
 * `src/data/events.ts` — todos os eventos caem nesse caso neste protótipo.
 */
export function EventCover({
  image,
  alt,
  sizes,
  priority,
  iconClassName = "h-10 w-10",
}: EventCoverProps) {
  if (!image) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-river">
        <ImageOff className={`text-white/80 ${iconClassName}`} aria-hidden />
        <span className="sr-only">Capa de {alt} não disponível</span>
      </div>
    );
  }

  return (
    <Image
      src={image}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover"
    />
  );
}
