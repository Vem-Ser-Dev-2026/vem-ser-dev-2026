"use client";

import { useState, type FormEvent } from "react";
import { HOME_BENEFIT_ICON_FALLBACK, HOME_ICON_NAMES } from "@/lib/home-icons";

export type HomeBenefitFormValues = {
  eyebrow: string;
  titulo: string;
  icone: string;
  ordem: string;
};

const EMPTY_VALUES: HomeBenefitFormValues = {
  eyebrow: "",
  titulo: "",
  icone: HOME_BENEFIT_ICON_FALLBACK,
  ordem: "0",
};

const fieldClassName =
  "rounded-lg border border-input-border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de um card de "Benefícios" (`public.home_benefit` -- ver
 * supabase/migrations/0008_home_content.sql), reaproveitado tanto pra criar
 * quanto pra editar (mesmo padrão de SobreCardForm).
 */
export function HomeBenefitForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: HomeBenefitFormValues;
  onSave: (values: HomeBenefitFormValues) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<HomeBenefitFormValues>(
    initial ?? EMPTY_VALUES,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof HomeBenefitFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (
      values.eyebrow.trim() === "" ||
      values.titulo.trim() === "" ||
      saving
    ) {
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
        placeholder="Eyebrow (ex. PARA ARTISTAS)"
        value={values.eyebrow}
        onChange={(event) => update("eyebrow", event.target.value)}
        className={`${fieldClassName} w-full`}
      />
      <textarea
        placeholder="Título do card"
        value={values.titulo}
        onChange={(event) => update("titulo", event.target.value)}
        rows={2}
        className={`${fieldClassName} w-full resize-none`}
      />
      <div className="flex gap-2">
        <select
          value={values.icone}
          onChange={(event) => update("icone", event.target.value)}
          className={`${fieldClassName} flex-1`}
          aria-label="Ícone"
        >
          {HOME_ICON_NAMES.map((name) => (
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
            values.eyebrow.trim() === "" ||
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
