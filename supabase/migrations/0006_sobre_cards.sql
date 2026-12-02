-- =============================================================================
-- Cards da página /sobre -- antes hardcoded direto no componente (ver
-- src/app/sobre/page.tsx, comentário "página 100% estática"). Esta migration
-- cria uma tabela simples para que o admin edite esse conteúdo sem precisar
-- de deploy.
--
-- `icone` guarda só o nome do ícone lucide-react (ex. 'Target', 'Workflow',
-- 'Rocket') como texto -- o componente da página já faz esse mapeamento
-- nome -> componente de ícone no cliente; não dá pra guardar o componente em
-- si no banco.
-- =============================================================================

create table public.sobre_card (
  card_id         bigint generated always as identity primary key,
  titulo          text not null,
  texto           text not null,
  icone           text not null default 'Sparkles',
  ordem           integer not null default 0,
  atualizado_em   timestamptz not null default now()
);

comment on table public.sobre_card is
  'Cards de conteúdo da página /sobre, editáveis pelo admin. Ver 0006.';

alter table public.sobre_card enable row level security;

create policy "sobre_card_select_public" on public.sobre_card
  for select
  to anon, authenticated
  using (true);

create policy "sobre_card_admin_all" on public.sobre_card
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Seed com o texto atual do Golden Master (mesmo conteúdo que já estava
-- hardcoded), para a página não ficar vazia até o admin editar algo.
insert into public.sobre_card (titulo, texto, icone, ordem) values
  ('Objetivo', 'Centralizar em um só lugar os artistas da cidade, facilitando que população, empresas e poder público encontrem talentos locais.', 'Target', 1),
  ('Como funciona', 'Artistas se cadastram, a equipe responsável analisa e aprova, e os perfis ficam disponíveis para busca, mapa e oportunidades.', 'Workflow', 2),
  ('Próximos passos', 'Este é um protótipo. A versão final pode incluir banco de dados, login de artistas, integração com mapas reais e relatórios.', 'Rocket', 3);
