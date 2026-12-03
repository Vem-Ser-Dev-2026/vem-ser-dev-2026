"use client";

import { useState, type FormEvent } from "react";
import {
  HOME_HOW_IT_WORKS_ICON_FALLBACK,
  HOME_ICON_NAMES,
} from "@/lib/home-icons";

export type HomeStepFormValues = {
  numero: string;
  titulo: string;
  icone: string;
  ordem: string;
};

const EMPTY_VALUES: HomeStepFormValues = {
  numero: "",
  titulo: "",
  icone: HOME_HOW_IT_WORKS_ICON_FALLBACK,
  ordem: "0",
};

const fieldClassName =
  "rounded-lg border border-input-border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de um passo de "Como Funciona" (`public.home_how_it_works_step`
 * -- ver supabase/migrations/0008_home_content.sql), reaproveitado tanto pra
 * criar quanto pra editar (mesmo padrão de SobreCardForm).
 */
export function HomeStepForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: HomeStepFormValues;
  onSave: (values: HomeStepFormValues) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<HomeStepFormValues>(
    initial ?? EMPTY_VALUES,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof HomeStepFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (values.numero.trim() === "" || values.titulo.trim() === "" || saving) {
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
      <div className="flex gap-2">
        <input
          placeholder="Número (ex. 01)"
          value={values.numero}
          onChange={(event) => update("numero", event.target.value)}
          className={`${fieldClassName} w-28`}
          aria-label="Número"
        />
        <input
          placeholder="Ordem"
          type="number"
          value={values.ordem}
          onChange={(event) => update("ordem", event.target.value)}
          className={`${fieldClassName} w-24`}
          aria-label="Ordem"
        />
      </div>
      <textarea
        placeholder="Título do passo"
        value={values.titulo}
        onChange={(event) => update("titulo", event.target.value)}
        rows={2}
        className={`${fieldClassName} w-full resize-none`}
      />
      <select
        value={values.icone}
        onChange={(event) => update("icone", event.target.value)}
        className={`${fieldClassName} w-full`}
        aria-label="Ícone"
      >
        {HOME_ICON_NAMES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>

      {error && <p className="text-xs text-accent">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={
            values.numero.trim() === "" ||
            values.titulo.trim() === "" ||
            saving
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
