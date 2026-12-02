/**
 * Badge âmbar "Dados fictícios — protótipo para demonstração", usado em
 * qualquer tela que precise sinalizar dados de exemplo (origem: /mapa).
 * Extraído para componente compartilhado para não duplicar o estilo quando
 * outras telas (ex. /eventos) precisarem do mesmo aviso.
 */
export function FictionalDataBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent/15 px-4 py-1.5 text-xs font-semibold text-accent ${className}`}
    >
      <span aria-hidden>•</span>
      Dados fictícios — protótipo para demonstração
    </span>
  );
}
