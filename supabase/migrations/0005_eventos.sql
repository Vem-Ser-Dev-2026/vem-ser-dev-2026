-- =============================================================================
-- Eventos/oportunidades (/eventos) -- antes 100% mock (src/data/events.ts),
-- sem nenhum modelo no banco. Esta migration cria a tabela real para que o
-- admin consiga criar/editar/remover oportunidades e o site público passe a
-- listar dados reais em vez do mock.
--
-- Decisões de simplificação (mesmo espírito das migrations anteriores):
--   - `categoria_id` reaproveita `public.categoria` (mesmo catálogo usado
--     pelos artistas) -- o mock já documentava que eventos usam um
--     subconjunto das mesmas categorias, sem lista própria.
--   - `tipo` vira CHECK sobre text (mesmo padrão de `artista.status`/
--     `tipo_agente`), não enum Postgres.
--   - `data_exibicao` fica como texto livre (ex. "15 Nov 2026", "Jan 2027"),
--     igual ao mock -- não todo evento tem uma data exata navegável, então
--     não vale a complexidade de um campo `date`/`timestamptz` aqui.
--   - `requisitos` vira `text[]` (lista simples), sem tabela própria.
--   - `imagem_path` segue o mesmo padrão de `artista.foto_path`: guarda só o
--     path do objeto no Storage (bucket `eventos`, criado via dashboard,
--     não por esta migration -- mesmo motivo do bucket `artistas`).
-- =============================================================================

create table public.evento (
  evento_id       bigint generated always as identity primary key,
  slug            text not null unique,
  titulo          text not null,
  tipo            text not null
                     check (tipo in (
                       'Chamamento', 'Contratação', 'Expositores',
                       'Curadoria', 'Oficineiros'
                     )),
  categoria_id    bigint references public.categoria (categoria_id),
  data_exibicao   text not null,
  local           text not null,
  descricao       text not null,
  requisitos      text[] not null default '{}',
  imagem_path     text,
  publicado       boolean not null default true,
  criado_por      uuid references public.usuario (usuario_id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index idx_evento_categoria_id on public.evento (categoria_id);

comment on table public.evento is
  'Oportunidades/chamamentos culturais (/eventos). Antes mock puro -- ver 0005.';

alter table public.evento enable row level security;

-- Leitura pública só do que está publicado; admin vê tudo (inclusive
-- rascunho) para poder revisar antes de publicar.
create policy "evento_select_public" on public.evento
  for select
  to anon, authenticated
  using (publicado = true or public.is_admin(auth.uid()));

-- Escrita 100% restrita a admin -- eventos não têm "dono" (não são criados
-- por artista, só pela equipe que roda a plataforma).
create policy "evento_admin_all" on public.evento
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
