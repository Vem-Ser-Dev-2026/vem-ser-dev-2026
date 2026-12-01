"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

type ShareProfileButtonProps = {
  artistName: string;
  className?: string;
};

/**
 * Botão "Compartilhar perfil" com AÇÃO REAL: usa a Web Share API quando
 * disponível (mobile / navegadores compatíveis); se não houver suporte, ou
 * se o compartilhamento falhar sem ter sido cancelado pelo usuário, cai para
 * copiar o link da página na área de transferência e mostra feedback
 * "Link copiado!" por 2s.
 */
export function ShareProfileButton({
  artistName,
  className,
}: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    const shareData = {
      title: `${artistName} | Arte Piracicaba`,
      text: `Confira o perfil de ${artistName} na Arte Piracicaba.`,
      url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Usuário cancelou o share nativo, ou o navegador não conseguiu
        // completar — cai para o fallback de copiar o link abaixo.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard indisponível (ex. contexto não seguro) — sem feedback,
      // mas sem travar a interação.
    }
  }

  return (
    <button type="button" onClick={handleShare} className={className}>
      {copied ? (
        <Check className="h-4 w-4" aria-hidden />
      ) : (
        <Share2 className="h-4 w-4" aria-hidden />
      )}
      {copied ? "Link copiado!" : "Compartilhar perfil"}
    </button>
  );
}
