"use client";

import { useState, type FormEvent } from "react";
import { SOBRE_ICON_FALLBACK, SOBRE_ICON_NAMES } from "@/lib/sobre-icons";

export type SobreCardFormValues = {
  titulo: string;
  texto: string;
  icone: string;
  ordem: string;
};

const EMPTY_VALUES: SobreCardFormValues = {
  titulo: "",
  texto: "",
  icone: SOBRE_ICON_FALLBACK,
  ordem: "0",
};

const fieldClassName =
  "rounded-lg border border-input-border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de card de /sobre (ver 0006_sobre_cards.sql), reaproveitado
 * tanto pra criar quanto pra editar (valores iniciais vazios = criação) --
 * mesmo padrão de `EspacoCulturalForm` (VSD26-30). As opções de `icone` vêm
 * de `SOBRE_ICON_NAMES`, a mesma lista que a página pública usa pra
 * resolver o nome salvo em um componente de ícone -- nunca é digitado
 * livre, pra garantir que o valor salvo sempre bata com um ícone real.
 */
export function SobreCardForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: SobreCardFormValues;
  onSave: (values: SobreCardFormValues) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<SobreCardFormValues>(
    initial ?? EMPTY_VALUES,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof SobreCardFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (values.titulo.trim() === "" || values.texto.trim() === "" || saving) {
      return;
    }
    setSaving(true);
    setError(null);
    const ok = await onSave(values);
    setSaving(false);
    if (!ok) setError("Não foi possível salvar.");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3"
    >
      <input
        placeholder="Título"
        value={values.titulo}
        onChange={(event) => update("titulo", event.target.value)}
        className={`${fieldClassName} w-full`}
      />
      <textarea
        placeholder="Texto"
        value={values.texto}
        onChange={(event) => update("texto", event.target.value)}
        rows={3}
        className={`${fieldClassName} w-full resize-none`}
      />
      <div className="flex gap-2">
        <select
          value={values.icone}
          onChange={(event) => update("icone", event.target.value)}
          className={`${fieldClassName} flex-1`}
          aria-label="Ícone"
        >
          {SOBRE_ICON_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <input
          placeholder="Ordem"
          type="number"
          value={values.ordem}
          onChange={(event) => update("ordem", event.target.value)}
          className={`${fieldClassName} w-24`}
          aria-label="Ordem"
        />
      </div>

      {error && <p className="text-xs text-accent">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={
            values.titulo.trim() === "" || values.texto.trim() === "" || saving
          }
          className="h-8 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          Salvar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-8 rounded-full border border-border px-4 text-xs font-semibold text-foreground hover:bg-secondary"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
