import Image from "next/image";
import { ImageOff } from "lucide-react";

type ArtistPhotoProps = {
  image: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  iconClassName?: string;
};

/**
 * Preenche o container `relative` do pai (via `fill`, como `next/image`).
 * Quando `image` é `null` (artista sem foto real cadastrada), renderiza um
 * placeholder visual (gradiente da marca + ícone) no lugar da foto.
 * REIMPLEMENT: Golden Master mostra fotos reais para todos os artistas;
 * "Grupo Raízes do Cururu" e "DJ Maré" não têm asset de foto disponível
 * neste protótipo.
 */
export function ArtistPhoto({
  image,
  alt,
  sizes,
  priority,
  iconClassName = "h-10 w-10",
}: ArtistPhotoProps) {
  if (!image) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-river">
        <ImageOff className={`text-white/80 ${iconClassName}`} aria-hidden />
        <span className="sr-only">Foto de {alt} não disponível</span>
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
