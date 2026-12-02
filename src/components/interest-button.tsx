"use client";

import { useState } from "react";
import { CheckCircle2, Heart } from "lucide-react";

type InterestButtonProps = {
  className?: string;
};

/**
 * Botão "Tenho interesse" da página de detalhe de evento (único trecho
 * client-side de `/eventos/[slug]`, isolado para não tornar a página
 * inteira client por causa de um botão). Ao clicar, troca inline (sem
 * navegação/modal/toast) para uma mensagem de confirmação — é só estado
 * local de UI (`useState`), SEM persistir em nenhum lugar. Conferido ao vivo
 * no Golden Master: o clique não grava nada no backend, apenas troca o
 * conteúdo do mesmo card. Ver nota MELHORIA_PROPOSTA no resumo da tarefa
 * caso isso deva virar persistência real no futuro.
 */
export function InterestButton({ className = "" }: InterestButtonProps) {
  const [registered, setRegistered] = useState(false);

  if (registered) {
    return (
      <div
        role="status"
        className={`flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-5 py-3 text-sm font-semibold text-green-700 ${className}`}
      >
        <CheckCircle2 className="h-5 w-5 flex-shrink-0" aria-hidden />
        Interesse registrado! Os organizadores poderão entrar em contato.
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRegistered(true)}
      className={`flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground shadow-glow transition-transform hover:-translate-y-0.5 ${className}`}
    >
      <Heart className="h-4 w-4" aria-hidden />
      Tenho interesse
    </button>
  );
}
