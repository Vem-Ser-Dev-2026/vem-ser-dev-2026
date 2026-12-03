"use client";

import { useState, type FormEvent } from "react";

export type HomeHeroFormValues = {
  badge_texto: string;
  titulo_prefixo: string;
  titulo_destaque: string;
  titulo_sufixo: string;
  subtitulo: string;
  cta_primario_label: string;
  cta_secundario_label: string;
  /** Lista separada por vírgula -- mesma convenção de `especialidades` no
   * resto do projeto. Convertido pra text[] (`chips`) só no momento de
   * salvar, em HomePanel. */
  chips: string;
};

const fieldClassName =
  "h-10 w-full rounded-lg border border-input-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary";

const textareaClassName =
  "w-full rounded-lg border border-input-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

/**
 * Formulário de edição do Hero da home (`public.home_hero`, singleton
 * id=1 -- ver supabase/migrations/0008_home_content.sql). Sem criar/excluir
 * linha, só editar e salvar (mesmo padrão de HomeConnectionForm).
 */
export function HomeHeroForm({
  initial,
  onSave,
}: {
  initial: HomeHeroFormValues;
  onSave: (values: HomeHeroFormValues) => Promise<boolean>;
}) {
  const [values, setValues] = useState<HomeHeroFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function update<K extends keyof HomeHeroFormValues>(
    field: K,
    value: HomeHeroFormValues[K],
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
          Badge (acima do título)
        </label>
        <input
          value={values.badge_texto}
          onChange={(event) => update("badge_texto", event.target.value)}
          className={`${fieldClassName} mt-1`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Título (prefixo)
          </label>
          <input
            value={values.titulo_prefixo}
            onChange={(event) =>
              update("titulo_prefixo", event.target.value)
            }
            className={`${fieldClassName} mt-1`}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Título (destaque)
          </label>
          <input
            value={values.titulo_destaque}
            onChange={(event) =>
              update("titulo_destaque", event.target.value)
            }
            className={`${fieldClassName} mt-1`}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Título (sufixo)
          </label>
          <input
            value={values.titulo_sufixo}
            onChange={(event) => update("titulo_sufixo", event.target.value)}
            className={`${fieldClassName} mt-1`}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground">
          Subtítulo
        </label>
        <textarea
          value={values.subtitulo}
          onChange={(event) => update("subtitulo", event.target.value)}
          rows={3}
          className={`${textareaClassName} mt-1 resize-none`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-muted-foreground">
            Botão primário (vai para /artistas)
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
            Botão secundário (vai para /cadastro)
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

      <div>
        <label className="text-xs font-semibold text-muted-foreground">
          Chips de categoria (separados por vírgula)
        </label>
        <input
          value={values.chips}
          onChange={(event) => update("chips", event.target.value)}
          className={`${fieldClassName} mt-1`}
        />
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
