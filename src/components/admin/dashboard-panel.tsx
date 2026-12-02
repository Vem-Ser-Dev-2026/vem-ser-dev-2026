"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Tags, Users } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Counts = {
  pendentes: number;
  aprovados: number;
  reprovados: number;
  mensagens: number;
  categorias: number;
  bairros: number;
};

/**
 * Painel inicial do admin: contagens rápidas + atalho pra cada área. Cada
 * contagem é uma query separada (`count: "exact", head: true"` -- só conta,
 * não traz linha nenhuma) porque são tabelas diferentes; Postgres/Supabase
 * não tem um jeito de agregar contagem de várias tabelas numa única chamada
 * REST sem uma view/RPC dedicada, que não se justifica só para isto.
 */
export function DashboardPanel() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabaseBrowserClient();

        const [pendentes, aprovados, reprovados, mensagens, categorias, bairros] =
          await Promise.all([
            supabase
              .from("artista")
              .select("*", { count: "exact", head: true })
              .eq("status", "pendente"),
            supabase
              .from("artista")
              .select("*", { count: "exact", head: true })
              .eq("status", "aprovado"),
            supabase
              .from("artista")
              .select("*", { count: "exact", head: true })
              .eq("status", "reprovado"),
            supabase
              .from("contato_mensagem")
              .select("*", { count: "exact", head: true }),
            supabase
              .from("categoria")
              .select("*", { count: "exact", head: true }),
            supabase
              .from("bairro")
              .select("*", { count: "exact", head: true }),
          ]);

        const results = [
          pendentes,
          aprovados,
          reprovados,
          mensagens,
          categorias,
          bairros,
        ];
        if (results.some((r) => r.error)) {
          results
            .filter((r) => r.error)
            .forEach((r) => console.error("Erro ao contar registros:", r.error));
          if (active) setError(true);
          return;
        }

        if (active) {
          setCounts({
            pendentes: pendentes.count ?? 0,
            aprovados: aprovados.count ?? 0,
            reprovados: reprovados.count ?? 0,
            mensagens: mensagens.count ?? 0,
            categorias: categorias.count ?? 0,
            bairros: bairros.count ?? 0,
          });
        }
      } catch (err) {
        console.error("Erro inesperado ao carregar painel:", err);
        if (active) setError(true);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Painel
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Visão geral do que precisa de atenção.
      </p>

      {error ? (
        <p className="mt-6 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
          Não foi possível carregar as contagens agora. Tente recarregar a
          página.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryCard
            icon={Users}
            label="Artistas pendentes de aprovação"
            value={counts?.pendentes}
            href="/admin/artistas?status=pendente"
            highlight={!!counts && counts.pendentes > 0}
          />
          <SummaryCard
            icon={Users}
            label="Artistas aprovados"
            value={counts?.aprovados}
            href="/admin/artistas?status=aprovado"
          />
          <SummaryCard
            icon={Users}
            label="Artistas reprovados"
            value={counts?.reprovados}
            href="/admin/artistas?status=reprovado"
          />
          <SummaryCard
            icon={Mail}
            label="Mensagens de contato"
            value={counts?.mensagens}
            href="/admin/mensagens"
          />
          <SummaryCard
            icon={Tags}
            label="Categorias cadastradas"
            value={counts?.categorias}
            href="/admin/categorias"
          />
          <SummaryCard
            icon={MapPin}
            label="Bairros cadastrados"
            value={counts?.bairros}
            href="/admin/bairros"
          />
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  href,
  highlight = false,
}: {
  icon: typeof Users;
  label: string;
  value: number | undefined;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-3xl border p-5 shadow-soft transition-colors hover:bg-secondary/40 ${
        highlight
          ? "border-accent/40 bg-accent/5"
          : "border-border bg-card"
      }`}
    >
      <Icon
        className={`h-5 w-5 ${highlight ? "text-accent" : "text-primary"}`}
        aria-hidden
      />
      <p className="mt-3 font-heading text-3xl font-bold text-foreground">
        {value ?? "–"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </Link>
  );
}
