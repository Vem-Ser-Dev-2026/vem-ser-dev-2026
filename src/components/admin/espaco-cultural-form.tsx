"use client";

import { useState, type FormEvent } from "react";

export type EspacoFormValues = {
  nome: string;
  natureza: string;
  tipo_espaco: string;
  endereco: string;
  capacidade: string;
  latitude: string;
  longitude: string;
};

const EMPTY_VALUES: EspacoFormValues = {
  nome: "",
  natureza: "",
  tipo_espaco: "",
  endereco: "",
  capacidade: "",
  latitude: "",
  longitude: "",
};

const fieldClassName =
  "h-8 rounded-lg border border-input-border bg-background px-2 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de espaço cultural (VSD26-30), reaproveitado tanto pra criar
 * quanto pra editar (valores iniciais vazios = criação). Campos numéricos
 * ficam como texto enquanto editados -- conversão pra number|null só no
 * momento de salvar (`onSave`), fora deste componente.
 */
export function EspacoCulturalForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: EspacoFormValues;
  onSave: (values: EspacoFormValues) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<EspacoFormValues>(
    initial ?? EMPTY_VALUES,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof EspacoFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (values.nome.trim() === "" || saving) return;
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
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          placeholder="Nome"
          value={values.nome}
          onChange={(event) => update("nome", event.target.value)}
          className={fieldClassName}
        />
        <input
          placeholder="Natureza"
          value={values.natureza}
          onChange={(event) => update("natureza", event.target.value)}
          className={fieldClassName}
        />
        <input
          placeholder="Tipo de espaço"
          value={values.tipo_espaco}
          onChange={(event) => update("tipo_espaco", event.target.value)}
          className={fieldClassName}
        />
        <input
          placeholder="Endereço"
          value={values.endereco}
          onChange={(event) => update("endereco", event.target.value)}
          className={fieldClassName}
        />
        <input
          placeholder="Capacidade"
          type="number"
          min={0}
          value={values.capacidade}
          onChange={(event) => update("capacidade", event.target.value)}
          className={fieldClassName}
        />
        <div className="flex gap-2">
          <input
            placeholder="Latitude"
            type="number"
            step="any"
            value={values.latitude}
            onChange={(event) => update("latitude", event.target.value)}
            className={`${fieldClassName} w-1/2`}
          />
          <input
            placeholder="Longitude"
            type="number"
            step="any"
            value={values.longitude}
            onChange={(event) => update("longitude", event.target.value)}
            className={`${fieldClassName} w-1/2`}
          />
        </div>
      </div>

      {error && <p className="text-xs text-accent">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={values.nome.trim() === "" || saving}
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
