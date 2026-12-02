"use client";

import { useState, type FormEvent } from "react";

export type EventoFormValues = {
  slug: string;
  titulo: string;
  tipo: string;
  categoria_id: string;
  data_exibicao: string;
  local: string;
  descricao: string;
  requisitos: string;
  publicado: boolean;
};

const EMPTY_VALUES: EventoFormValues = {
  slug: "",
  titulo: "",
  tipo: "Chamamento",
  categoria_id: "",
  data_exibicao: "",
  local: "",
  descricao: "",
  requisitos: "",
  publicado: true,
};

const TIPOS = [
  "Chamamento",
  "Contratação",
  "Expositores",
  "Curadoria",
  "Oficineiros",
] as const;

const fieldClassName =
  "h-10 rounded-lg border border-input-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary";

const textareaClassName =
  "rounded-lg border border-input-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

type Categoria = { categoria_id: number; nome: string };

/**
 * Formulário de evento/oportunidade (VSD26-XX), reaproveitado pra criar e
 * editar -- mesmo padrão de `EspacoCulturalForm`. `requisitos` fica como
 * textarea de texto livre aqui (um item por linha); a conversão pra
 * `text[]` só acontece no momento de salvar, em `EventosPanel`. Upload da
 * imagem de capa também é responsabilidade de quem chama `onSave`, porque
 * precisa do `evento_id` (só existe depois do insert).
 */
export function EventoForm({
  initial,
  categorias,
  currentImagePath,
  onSave,
  onCancel,
}: {
  initial?: EventoFormValues;
  categorias: Categoria[];
  currentImagePath?: string | null;
  onSave: (
    values: EventoFormValues,
    imageFile: File | null,
  ) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<EventoFormValues>(
    initial ?? EMPTY_VALUES,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof EventoFormValues>(
    field: K,
    value: EventoFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  const isValid =
    values.slug.trim() !== "" &&
    values.titulo.trim() !== "" &&
    values.data_exibicao.trim() !== "" &&
    values.local.trim() !== "" &&
    values.descricao.trim() !== "";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isValid || saving) return;
    setSaving(true);
    setError(null);
    const ok = await onSave(values, imageFile);
    setSaving(false);
    if (!ok) setError("Não foi possível salvar.");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-border bg-secondary/30 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Slug
          <input
            placeholder="ex. festival-cultural"
            value={values.slug}
            onChange={(event) => update("slug", event.target.value)}
            className={fieldClassName}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Título
          <input
            placeholder="Título"
            value={values.titulo}
            onChange={(event) => update("titulo", event.target.value)}
            className={fieldClassName}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Tipo
          <select
            value={values.tipo}
            onChange={(event) => update("tipo", event.target.value)}
            className={fieldClassName}
          >
            {TIPOS.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Categoria
          <select
            value={values.categoria_id}
            onChange={(event) => update("categoria_id", event.target.value)}
            className={fieldClassName}
          >
            <option value="">Sem categoria</option>
            {categorias.map((categoria) => (
              <option
                key={categoria.categoria_id}
                value={categoria.categoria_id}
              >
                {categoria.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Data de exibição
          <input
            placeholder='ex. "15 Nov 2026" ou "Jan 2027"'
            value={values.data_exibicao}
            onChange={(event) => update("data_exibicao", event.target.value)}
            className={fieldClassName}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Local
          <input
            placeholder="Local"
            value={values.local}
            onChange={(event) => update("local", event.target.value)}
            className={fieldClassName}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Descrição
        <textarea
          value={values.descricao}
          onChange={(event) => update("descricao", event.target.value)}
          rows={3}
          className={textareaClassName}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Requisitos (um por linha)
        <textarea
          value={values.requisitos}
          onChange={(event) => update("requisitos", event.target.value)}
          rows={3}
          placeholder={
            "Ter perfil aprovado na plataforma\nResidir ou atuar em Piracicaba"
          }
          className={textareaClassName}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Imagem de capa
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) =>
            setImageFile(event.target.files?.[0] ?? null)
          }
          className="text-sm text-foreground"
        />
        {currentImagePath && (
          <span className="text-xs text-muted-foreground">
            Imagem atual: {currentImagePath.split("/").pop()} — escolha um
            arquivo para substituir.
          </span>
        )}
      </label>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          checked={values.publicado}
          onChange={(event) => update("publicado", event.target.checked)}
          className="h-4 w-4 rounded border-input-border"
        />
        Publicado
      </label>

      {error && <p className="text-xs text-accent">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!isValid || saving}
          className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          Salvar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 rounded-full border border-border px-4 text-sm font-semibold text-foreground hover:bg-secondary"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
