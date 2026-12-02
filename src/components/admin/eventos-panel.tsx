"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { EventoForm, type EventoFormValues } from "@/components/admin/evento-form";

type Evento = {
  evento_id: number;
  slug: string;
  titulo: string;
  tipo: string;
  categoria_id: number | null;
  data_exibicao: string;
  local: string;
  descricao: string;
  requisitos: string[];
  imagem_path: string | null;
  publicado: boolean;
  categoria: { nome: string } | null;
};

type Categoria = { categoria_id: number; nome: string };

const EVENTO_SELECT =
  "evento_id, slug, titulo, tipo, categoria_id, data_exibicao, local, descricao, requisitos, imagem_path, publicado, categoria(nome)";

async function fetchEventos(): Promise<Evento[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("evento")
    .select(EVENTO_SELECT)
    .order("evento_id", { ascending: false })
    .returns<Evento[]>();

  if (error) {
    console.error("Erro ao carregar eventos:", error);
    return null;
  }
  return data ?? [];
}

async function fetchCategorias(): Promise<Categoria[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categoria")
    .select("categoria_id, nome")
    .order("nome")
    .returns<Categoria[]>();

  if (error) {
    console.error("Erro ao carregar categorias:", error);
    return [];
  }
  return data ?? [];
}

function eventoToFormValues(evento: Evento): EventoFormValues {
  return {
    slug: evento.slug,
    titulo: evento.titulo,
    tipo: evento.tipo,
    categoria_id: evento.categoria_id?.toString() ?? "",
    data_exibicao: evento.data_exibicao,
    local: evento.local,
    descricao: evento.descricao,
    requisitos: evento.requisitos.join("\n"),
    publicado: evento.publicado,
  };
}

function splitRequisitos(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

function valuesToPayload(values: EventoFormValues) {
  return {
    slug: values.slug.trim(),
    titulo: values.titulo.trim(),
    tipo: values.tipo,
    categoria_id: values.categoria_id ? Number(values.categoria_id) : null,
    data_exibicao: values.data_exibicao.trim(),
    local: values.local.trim(),
    descricao: values.descricao.trim(),
    requisitos: splitRequisitos(values.requisitos),
    publicado: values.publicado,
  };
}

/**
 * CRUD de eventos/oportunidades (VSD26-XX) -- antes 100% mock em
 * `src/data/events.ts`. Mesmo padrão de `CategoriasPanel`/`BairrosPanel`:
 * lista + confirmação inline de exclusão. Upload da imagem de capa segue o
 * padrão de duas etapas de `registration-form.tsx` (insert pra obter o
 * `evento_id`, só então upload + update de `imagem_path`) -- por isso
 * `uploadImagem` é chamado depois do insert/update do registro, nunca
 * antes.
 */
export function EventosPanel() {
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      const [eventosData, categoriasData] = await Promise.all([
        fetchEventos(),
        fetchCategorias(),
      ]);
      if (!active) return;
      if (eventosData === null) {
        setError(true);
        return;
      }
      setEventos(eventosData);
      setCategorias(categoriasData);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    const data = await fetchEventos();
    if (data !== null) setEventos(data);
  }

  async function uploadImagem(eventoId: number, file: File) {
    const supabase = getSupabaseBrowserClient();
    const extensao = file.name.split(".").pop() || "jpg";
    const path = `eventos/${eventoId}/capa.${extensao}`;

    const { error: uploadError } = await supabase.storage
      .from("eventos")
      .upload(path, file, { upsert: true });

    if (uploadError) {
      console.error("Erro ao enviar imagem do evento:", uploadError);
      return;
    }

    const { error: updateError } = await supabase
      .from("evento")
      .update({ imagem_path: path })
      .eq("evento_id", eventoId);

    if (updateError) {
      console.error(
        "Imagem enviada, mas falhou ao salvar imagem_path:",
        updateError,
      );
    }
  }

  async function handleCreate(
    values: EventoFormValues,
    imageFile: File | null,
  ): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    const { data, error: insertError } = await supabase
      .from("evento")
      .insert(valuesToPayload(values))
      .select("evento_id")
      .single();

    if (insertError || !data) {
      console.error("Erro ao criar evento:", insertError);
      return false;
    }

    if (imageFile) {
      await uploadImagem(data.evento_id, imageFile);
    }

    setCreating(false);
    await refresh();
    return true;
  }

  async function handleUpdate(
    eventoId: number,
    values: EventoFormValues,
    imageFile: File | null,
  ): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    const { error: updateError } = await supabase
      .from("evento")
      .update(valuesToPayload(values))
      .eq("evento_id", eventoId);

    if (updateError) {
      console.error("Erro ao atualizar evento:", updateError);
      return false;
    }

    if (imageFile) {
      await uploadImagem(eventoId, imageFile);
    }

    setEditingId(null);
    await refresh();
    return true;
  }

  async function handleDelete(eventoId: number) {
    setDeleteError(null);
    const supabase = getSupabaseBrowserClient();
    const { error: deleteErr } = await supabase
      .from("evento")
      .delete()
      .eq("evento_id", eventoId);

    if (deleteErr) {
      console.error("Erro ao excluir evento:", deleteErr);
      // Mantém a caixa de confirmação aberta pra mostrar o erro no lugar
      // certo, mesmo achado já aplicado em BairrosPanel/handleDeleteEspaco.
      setDeleteError("Não foi possível excluir.");
      return;
    }
    setDeletingId(null);
    await refresh();
  }

  async function handleTogglePublicado(evento: Evento) {
    const supabase = getSupabaseBrowserClient();
    const { error: toggleError } = await supabase
      .from("evento")
      .update({ publicado: !evento.publicado })
      .eq("evento_id", evento.evento_id);

    if (toggleError) {
      console.error("Erro ao alternar publicação do evento:", toggleError);
      return;
    }
    await refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Eventos e oportunidades
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chamadas, contratações e demais oportunidades listadas em
            /eventos.
          </p>
        </div>
        {!creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Novo evento
          </button>
        )}
      </div>

      {creating && (
        <div className="mt-6">
          <EventoForm
            categorias={categorias}
            onSave={handleCreate}
            onCancel={() => setCreating(false)}
          />
        </div>
      )}

      <div className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
            Não foi possível carregar os eventos agora.
          </p>
        ) : eventos === null ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : eventos.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhum evento cadastrado ainda.
          </p>
        ) : (
          eventos.map((evento) =>
            editingId === evento.evento_id ? (
              <div
                key={evento.evento_id}
                className="rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <EventoForm
                  initial={eventoToFormValues(evento)}
                  categorias={categorias}
                  currentImagePath={evento.imagem_path}
                  onSave={(values, imageFile) =>
                    handleUpdate(evento.evento_id, values, imageFile)
                  }
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <div
                key={evento.evento_id}
                className="rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                        {evento.tipo}
                      </span>
                      {evento.categoria?.nome && (
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {evento.categoria.nome}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTogglePublicado(evento)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                          evento.publicado
                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                            : "bg-accent/15 text-accent hover:bg-accent/25"
                        }`}
                      >
                        {evento.publicado ? "Publicado" : "Rascunho"}
                      </button>
                    </div>
                    <h3 className="mt-2 font-heading text-lg font-bold text-foreground">
                      {evento.titulo}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      /eventos/{evento.slug}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {evento.data_exibicao} — {evento.local}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingId(evento.evento_id)}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Editar
                    </button>
                    {deletingId === evento.evento_id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-foreground">
                          Excluir?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(evento.evento_id)}
                          className="text-sm font-semibold text-accent hover:underline"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingId(null);
                            setDeleteError(null);
                          }}
                          className="text-sm font-medium text-muted-foreground hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(evento.evento_id)}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
                {deletingId === evento.evento_id && deleteError && (
                  <p role="alert" className="mt-2 text-xs text-accent">
                    {deleteError}
                  </p>
                )}
              </div>
            ),
          )
        )}
      </div>
    </div>
  );
}
