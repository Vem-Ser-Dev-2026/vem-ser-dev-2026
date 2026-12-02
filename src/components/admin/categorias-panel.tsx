"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { EditableNameRow } from "@/components/admin/editable-name-row";

type Subcategoria = { subcategoria_id: number; nome: string };
type Categoria = {
  categoria_id: number;
  nome: string;
  subcategoria: Subcategoria[];
};

async function fetchCategorias(): Promise<Categoria[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categoria")
    .select("categoria_id, nome, subcategoria(subcategoria_id, nome)")
    .order("nome")
    .returns<Categoria[]>();

  if (error) {
    console.error("Erro ao carregar categorias:", error);
    return null;
  }
  return data ?? [];
}

/**
 * Gestão de categorias e subcategorias (VSD26-29). Exclusão de categoria com
 * subcategoria vinculada é bloqueada pelo próprio banco (FK sem CASCADE em
 * `subcategoria.categoria_id`) -- aqui só traduzimos o erro em mensagem
 * legível, não tentamos adivinhar/duplicar essa regra no front.
 */
export function CategoriasPanel() {
  const [categorias, setCategorias] = useState<Categoria[] | null>(null);
  const [error, setError] = useState(false);
  const [novaCategoria, setNovaCategoria] = useState("");
  const [addingCategoria, setAddingCategoria] = useState(false);
  const [categoriaError, setCategoriaError] = useState<string | null>(null);
  const [novaSubcategoria, setNovaSubcategoria] = useState<
    Record<number, string>
  >({});
  const [addingSubcategoriaFor, setAddingSubcategoriaFor] = useState<
    number | null
  >(null);
  const [subcategoriaError, setSubcategoriaError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function run() {
      const data = await fetchCategorias();
      if (!active) return;
      if (data === null) {
        setError(true);
        return;
      }
      setCategorias(data);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    const data = await fetchCategorias();
    if (data !== null) setCategorias(data);
  }

  async function handleAddCategoria() {
    const nome = novaCategoria.trim();
    if (nome === "" || addingCategoria) return;
    setAddingCategoria(true);
    setCategoriaError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: insertError } = await supabase
        .from("categoria")
        .insert({ nome });
      if (insertError) {
        console.error("Erro ao criar categoria:", insertError);
        setCategoriaError(
          "Não foi possível criar -- talvez já exista uma categoria com esse nome.",
        );
      } else {
        setNovaCategoria("");
        await refresh();
      }
    } finally {
      setAddingCategoria(false);
    }
  }

  async function handleRenameCategoria(categoriaId: number, nome: string) {
    const supabase = getSupabaseBrowserClient();
    const { error: updateError } = await supabase
      .from("categoria")
      .update({ nome })
      .eq("categoria_id", categoriaId);
    if (updateError) {
      console.error("Erro ao renomear categoria:", updateError);
      return false;
    }
    await refresh();
    return true;
  }

  async function handleDeleteCategoria(categoriaId: number) {
    const supabase = getSupabaseBrowserClient();
    const { error: deleteError } = await supabase
      .from("categoria")
      .delete()
      .eq("categoria_id", categoriaId);
    if (deleteError) {
      console.error("Erro ao excluir categoria:", deleteError);
      return false;
    }
    await refresh();
    return true;
  }

  async function handleAddSubcategoria(categoriaId: number) {
    const nome = (novaSubcategoria[categoriaId] ?? "").trim();
    if (nome === "") return;
    setSubcategoriaError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: insertError } = await supabase
        .from("subcategoria")
        .insert({ nome, categoria_id: categoriaId });
      if (insertError) {
        console.error("Erro ao criar subcategoria:", insertError);
        setSubcategoriaError("Não foi possível criar a subcategoria.");
      } else {
        setNovaSubcategoria((prev) => ({ ...prev, [categoriaId]: "" }));
        setAddingSubcategoriaFor(null);
        await refresh();
      }
    } catch (err) {
      console.error("Erro inesperado ao criar subcategoria:", err);
      setSubcategoriaError("Não foi possível criar a subcategoria.");
    }
  }

  async function handleRenameSubcategoria(
    subcategoriaId: number,
    nome: string,
  ) {
    const supabase = getSupabaseBrowserClient();
    const { error: updateError } = await supabase
      .from("subcategoria")
      .update({ nome })
      .eq("subcategoria_id", subcategoriaId);
    if (updateError) {
      console.error("Erro ao renomear subcategoria:", updateError);
      return false;
    }
    await refresh();
    return true;
  }

  async function handleDeleteSubcategoria(subcategoriaId: number) {
    const supabase = getSupabaseBrowserClient();
    const { error: deleteError } = await supabase
      .from("subcategoria")
      .delete()
      .eq("subcategoria_id", subcategoriaId);
    if (deleteError) {
      console.error("Erro ao excluir subcategoria:", deleteError);
      return false;
    }
    await refresh();
    return true;
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Categorias
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Taxonomia de atuação artística usada no cadastro e na busca pública.
      </p>

      <div className="mt-6 flex gap-2">
        <input
          type="text"
          value={novaCategoria}
          onChange={(event) => setNovaCategoria(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleAddCategoria();
          }}
          placeholder="Nome da nova categoria"
          aria-label="Nome da nova categoria"
          className="h-10 flex-1 max-w-sm rounded-full border border-input-border bg-background px-4 text-sm text-foreground outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handleAddCategoria}
          disabled={novaCategoria.trim() === "" || addingCategoria}
          className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Categoria
        </button>
      </div>
      {categoriaError && (
        <p role="alert" className="mt-2 text-sm text-accent">
          {categoriaError}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
            Não foi possível carregar as categorias agora.
          </p>
        ) : categorias === null ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : categorias.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma categoria cadastrada ainda.
          </p>
        ) : (
          categorias.map((categoria) => (
            <div
              key={categoria.categoria_id}
              className="rounded-2xl border border-border bg-card p-4 shadow-soft"
            >
              <EditableNameRow
                name={categoria.nome}
                onRename={(nome) =>
                  handleRenameCategoria(categoria.categoria_id, nome)
                }
                onDelete={() => handleDeleteCategoria(categoria.categoria_id)}
              />

              <div className="ml-4 mt-2 space-y-1 border-l border-border pl-4">
                {categoria.subcategoria.map((sub) => (
                  <EditableNameRow
                    key={sub.subcategoria_id}
                    name={sub.nome}
                    onRename={(nome) =>
                      handleRenameSubcategoria(sub.subcategoria_id, nome)
                    }
                    onDelete={() =>
                      handleDeleteSubcategoria(sub.subcategoria_id)
                    }
                  />
                ))}

                {addingSubcategoriaFor === categoria.categoria_id ? (
                  <div className="px-3 py-2">
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        type="text"
                        value={novaSubcategoria[categoria.categoria_id] ?? ""}
                        onChange={(event) =>
                          setNovaSubcategoria((prev) => ({
                            ...prev,
                            [categoria.categoria_id]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            handleAddSubcategoria(categoria.categoria_id);
                          }
                          if (event.key === "Escape") {
                            setAddingSubcategoriaFor(null);
                          }
                        }}
                        placeholder="Nome da subcategoria"
                        aria-label="Nome da nova subcategoria"
                        className="h-8 flex-1 rounded-lg border border-input-border bg-background px-2 text-sm text-foreground outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleAddSubcategoria(categoria.categoria_id)
                        }
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Salvar
                      </button>
                    </div>
                    {subcategoriaError && (
                      <p role="alert" className="mt-1 text-xs text-accent">
                        {subcategoriaError}
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSubcategoriaError(null);
                      setAddingSubcategoriaFor(categoria.categoria_id);
                    }}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                    Nova subcategoria
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
