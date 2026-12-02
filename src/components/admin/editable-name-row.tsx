"use client";

import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";

type EditableNameRowProps = {
  name: string;
  onRename: (newName: string) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
};

/**
 * Linha reutilizável "nome + editar + excluir", usada nos painéis de
 * categorias/subcategorias (VSD26-29) e bairros/espaços culturais
 * (VSD26-30) -- mesmo padrão de interação nos dois, extraído pra não
 * duplicar. Exclusão pede confirmação inline (sem `window.confirm`, que
 * trava a aba) antes de chamar `onDelete`.
 */
export function EditableNameRow({
  name,
  onRename,
  onDelete,
}: EditableNameRowProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const trimmed = value.trim();
    if (trimmed === "" || trimmed === name) {
      setEditing(false);
      setValue(name);
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await onRename(trimmed);
    setBusy(false);
    if (ok) {
      setEditing(false);
    } else {
      setError("Não foi possível salvar. Tente novamente.");
    }
  }

  async function handleDelete() {
    setBusy(true);
    setError(null);
    const ok = await onDelete();
    setBusy(false);
    if (!ok) {
      setConfirmingDelete(false);
      setError("Não foi possível excluir -- pode estar em uso.");
    }
  }

  if (confirmingDelete) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl bg-accent/5 px-3 py-2">
        <span className="text-sm text-foreground">Excluir &quot;{name}&quot;?</span>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="text-sm font-semibold text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            Confirmar
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="text-sm font-medium text-muted-foreground hover:underline"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-secondary/40">
        {editing ? (
          <input
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSave();
              if (event.key === "Escape") {
                setEditing(false);
                setValue(name);
              }
            }}
            className="h-8 flex-1 rounded-lg border border-input-border bg-background px-2 text-sm text-foreground outline-none focus:border-primary"
          />
        ) : (
          <span className="text-sm text-foreground">{name}</span>
        )}
        <div className="flex flex-shrink-0 gap-1">
          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSave}
                disabled={busy}
                aria-label="Salvar"
                className="rounded-lg p-1.5 text-primary hover:bg-secondary disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setValue(name);
                }}
                aria-label="Cancelar"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label={`Editar ${name}`}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`Excluir ${name}`}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-accent"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>
      {error && <p className="px-3 text-xs text-accent">{error}</p>}
    </div>
  );
}
