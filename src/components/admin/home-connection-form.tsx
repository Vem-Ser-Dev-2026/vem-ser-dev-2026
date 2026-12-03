"use client";

import { useState, type FormEvent } from "react";

export type HomeConnectionFormValues = {
  titulo: string;
  /** Lista separada por vírgula -- mesma convenção de `especialidades` no
   * resto do projeto. Convertido pra text[] (`chain`) só no momento de
   * salvar, em HomePanel. */
  chain: string;
  cta_primario_label: string;
  cta_secundario_label: string;
};

const fieldClassName =
  "h-10 w-full rounded-lg border border-input-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary";

const textareaClassName =
  "w-full rounded-lg border border-input-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de edição da seção "Conexão" da home (`public.home_connection`,
 * singleton id=1 -- ver supabase/migrations/0008_home_content.sql). Sem
 * criar/excluir linha, só editar e salvar (mesmo padrão de HomeHeroForm).
 */
export function HomeConnectionForm({
  initial,
  onSave,
}: {
  initial: HomeConnectionFormValues;
  onSave: (values: HomeConnectionFormValues) => Promise<boolean>;
}) {
  const [values, setValues] = useState<HomeConnectionFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function update<K extends keyof HomeConnectionFormValues>(
    field: K,
    value: HomeConnectionFormValues[K],
  ) {
    setSaved(false);
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const ok = await onSave(values);
    setSaving(false);
    if (ok) {
      setSaved(true);
    } else {
      setError("Não foi possível salvar.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-soft"
    >
      <div>
        <label className="text-xs font-semibold text-muted-foreground">
          Título
        </label>
        <textarea
          value={values.titulo}
          onChange={(event) => update("titulo", event.target.value)}
          rows={2}
          className={`${textareaClassName} mt-1 resize-none`}
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground">
          Elos da cadeia (separados por vírgula)
        </label>
        <input
          value={values.chain}
          onChange={(event) => update("chain", event.target.value)}
          className={`${fieldClassName} mt-1`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Botão primário (vai para /mapa)
          </label>
          <input
            value={values.cta_primario_label}
            onChange={(event) =>
              update("cta_primario_label", event.target.value)
            }
            className={`${fieldClassName} mt-1`}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Botão secundário (vai para /sobre)
          </label>
          <input
            value={values.cta_secundario_label}
            onChange={(event) =>
              update("cta_secundario_label", event.target.value)
            }
            className={`${fieldClassName} mt-1`}
          />
        </div>
      </div>

      {error && <p className="text-xs text-accent">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
        {saved && !saving && (
          <span className="text-xs font-semibold text-green-700">
            Salvo!
          </span>
        )}
      </div>
    </form>
  );
}
