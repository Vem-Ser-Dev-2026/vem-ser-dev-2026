-- =============================================================================
-- Conteúdo da home (/) -- Hero, Como Funciona, Benefícios e Conexão -- antes
-- 100% hardcoded nos componentes de seção (src/components/sections/*).
-- Mesmo motivo das migrations 0005/0006 (eventos, sobre): dar ao admin CRUD
-- real sobre todo o site, sem precisar de deploy para trocar uma frase.
--
-- `home_hero` e `home_connection` são singletons (1 linha fixa, id=1) --
-- não faz sentido ter mais de um Hero ou mais de uma seção de Conexão na
-- home. `home_how_it_works_step` e `home_benefit` são listas (CRUD completo,
-- ordenadas por `ordem`), mesmo padrão de `sobre_card`.
--
-- `icone` em ambas as listas guarda só o nome do ícone lucide-react (mesma
-- convenção de `sobre_card.icone` -- ver src/lib/sobre-icons.ts); o mapeamento
-- nome -> componente fica no código, não no banco.
--
-- CTAs: só o rótulo (label) do botão é editável. O destino (href) fica fixo
-- no componente (ex. "Encontrar Artistas" sempre aponta para /artistas) --
-- não expomos um campo de URL livre aqui para não criar um jeito de um admin
-- (mal-intencionado ou por engano) apontar um CTA da home para fora do site.
-- =============================================================================

create table public.home_hero (
  id                     smallint primary key default 1 check (id = 1),
  badge_texto            text not null,
  titulo_prefixo         text not null,
  titulo_destaque        text not null,
  titulo_sufixo          text not null,
  subtitulo              text not null,
  cta_primario_label     text not null,
  cta_secundario_label   text not null,
  chips                  text[] not null default '{}',
  atualizado_em          timestamptz not null default now()
);

comment on table public.home_hero is
  'Conteúdo do Hero da home (singleton, id=1 fixo). Ver 0008.';
comment on column public.home_hero.titulo_destaque is
  'Palavra/trecho do título com destaque visual (gradiente) -- ex. "talentos" em "Encontre os talentos de Piracicaba".';

create table public.home_how_it_works_step (
  step_id        bigint generated always as identity primary key,
  numero         text not null,
  titulo         text not null,
  icone          text not null default 'UserPlus',
  ordem          integer not null default 0,
  atualizado_em  timestamptz not null default now()
);

comment on table public.home_how_it_works_step is
  'Passos da seção "Como Funciona" da home. Ver 0008.';

create table public.home_benefit (
  benefit_id     bigint generated always as identity primary key,
  eyebrow        text not null,
  titulo         text not null,
  icone          text not null default 'Sparkles',
  ordem          integer not null default 0,
  atualizado_em  timestamptz not null default now()
);

comment on table public.home_benefit is
  'Cards da seção "Benefícios" da home. Ver 0008.';

create table public.home_connection (
  id                     smallint primary key default 1 check (id = 1),
  titulo                 text not null,
  chain                  text[] not null default '{}',
  cta_primario_label     text not null,
  cta_secundario_label   text not null,
  atualizado_em          timestamptz not null default now()
);

comment on table public.home_connection is
  'Conteúdo da seção de fechamento ("Conexão") da home (singleton, id=1 fixo). Ver 0008.';

alter table public.home_hero enable row level security;
alter table public.home_how_it_works_step enable row level security;
alter table public.home_benefit enable row level security;
alter table public.home_connection enable row level security;

create policy "home_hero_select_public" on public.home_hero
  for select to anon, authenticated using (true);
create policy "home_hero_admin_all" on public.home_hero
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "home_how_it_works_step_select_public" on public.home_how_it_works_step
  for select to anon, authenticated using (true);
create policy "home_how_it_works_step_admin_all" on public.home_how_it_works_step
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "home_benefit_select_public" on public.home_benefit
  for select to anon, authenticated using (true);
create policy "home_benefit_admin_all" on public.home_benefit
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "home_connection_select_public" on public.home_connection
  for select to anon, authenticated using (true);
create policy "home_connection_admin_all" on public.home_connection
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Seed com o texto atual (o mesmo que já estava hardcoded nos componentes),
-- para a home não ficar vazia até o admin editar algo.
insert into public.home_hero
  (id, badge_texto, titulo_prefixo, titulo_destaque, titulo_sufixo, subtitulo, cta_primario_label, cta_secundario_label, chips)
values (
  1,
  'Proposta de plataforma cultural · Piracicaba – SP',
  'Encontre os',
  'talentos',
  'de Piracicaba',
  'Uma plataforma para descobrir artistas, divulgar talentos locais e conectar pessoas, empresas e oportunidades culturais.',
  'Encontrar Artistas',
  'Quero me Cadastrar',
  array['Música', 'Dança', 'Teatro', 'Artes Visuais', 'Fotografia', 'Artesanato', 'Cultura Popular']
);

insert into public.home_how_it_works_step (numero, titulo, icone, ordem) values
  ('01', 'Um artista se cadastra.', 'UserPlus', 1),
  ('02', 'A Prefeitura analisa e aprova.', 'Shield', 2),
  ('03', 'O artista ganha um perfil profissional.', 'CircleCheck', 3),
  ('04', 'A população pesquisa e encontra artistas.', 'Search', 4),
  ('05', 'Novas oportunidades e contratações são geradas.', 'Handshake', 5);

insert into public.home_benefit (eyebrow, titulo, icone, ordem) values
  ('PARA ARTISTAS', 'Mais visibilidade e oportunidades', 'Music', 1),
  ('PARA A PREFEITURA', 'Mais organização e facilidade para encontrar talentos locais', 'Landmark', 2),
  ('PARA A POPULAÇÃO', 'Mais facilidade para descobrir e contratar artistas', 'Users', 3),
  ('PARA EMPRESAS E EVENTOS', 'Encontrar profissionais culturais de forma rápida', 'Building2', 4);

insert into public.home_connection (id, titulo, chain, cta_primario_label, cta_secundario_label) values (
  1,
  'Mais do que um cadastro: uma conexão entre talento e oportunidade.',
  array['Artistas', 'Prefeitura', 'População', 'Empresas', 'Eventos'],
  'Explorar o Mapa Cultural',
  'Ver painel da Prefeitura'
);
