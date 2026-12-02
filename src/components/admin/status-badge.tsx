const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  aprovado: "Aprovado",
  reprovado: "Reprovado",
};

const STATUS_CLASSNAME: Record<string, string> = {
  pendente: "bg-accent/15 text-accent",
  // Mesma dupla verde/vermelho já usada em interest-button.tsx para estados
  // de sucesso -- reaproveitando o precedente em vez de inventar outro tom.
  aprovado: "bg-green-50 text-green-700",
  reprovado: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  const className = STATUS_CLASSNAME[status] ?? "bg-secondary text-foreground";
  const label = STATUS_LABEL[status] ?? status;

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}
