-- =============================================================================
-- VSD26-13 -- Campos extras + seeds para o formulario de /cadastro
--
-- Esta migration SO ADICIONA em relacao a 0001/0002 -- nenhuma tabela/coluna
-- das migrations anteriores e alterada ou removida. Resolve 3 gaps entre o
-- Golden Master (https://prefeideadev.lovable.app/cadastro) e o schema real
-- ja commitado:
--
--   A. Golden Master tem 4 campos (Especialidades, Portfolio, Video,
--      Disponibilidade) sem contraparte em `public.artista` -> colunas novas
--      abaixo (decisao 9 do card VSD26-13).
--   B. `public.categoria` e `public.bairro` existem desde a 0001 mas estao
--      vazias -- sem linhas, o formulario nao tem o que listar nos <select>
--      nem FK valida pra gravar `artista.bairro_id` / `artista_categoria` ->
--      seed idempotente das 9 categorias / 8 bairros abaixo, espelhando
--      ARTIST_CATEGORIES / ARTIST_NEIGHBORHOODS de src/data/filters.ts
--      (decisao 10 do card).
--   C. GAP NOVO, encontrado so agora ao implementar o submit do formulario
--      (nao estava nas decisoes 1-12 do card -- documentado aqui porque
--      bloqueia QUALQUER cadastro, nao so um campo opcional):
--      `public.usuario.perfil_id` e `not null references public.perfil`,
--      mas `public.perfil` continua 100% vazia (a 0001 so criou a
--      CONVENCAO `descricao ilike 'admin'` via `is_admin()`, sem nenhuma
--      linha inserida -- ver supabase/README.md, secao "Seed do papel
--      admin"). Sem UMA linha de perfil "nao-admin" pra usar como default,
--      o insert em `usuario` no fluxo de signup falha SEMPRE (violacao de
--      FK -- nao existe nenhuma linha em `perfil` pra referenciar, qualquer
--      que seja o id escolhido). Resolvido aqui com o seed minimo
--      necessario: 1 linha com descricao = 'artista', claramente fora da
--      convencao `ilike 'admin'` (nao interfere em `is_admin()`). NAO
--      criamos nenhuma linha com descricao = 'admin' aqui -- isso continua
--      sendo decisao do Fabio, exatamente como o README ja documentava.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- A. Colunas novas em public.artista
-- MELHORIA_PROPOSTA (decisao 9 do card VSD26-13): campos presentes na UI do
-- Golden Master (Bloco 2 -- Especialidades, Portfolio/link, Link de video,
-- Disponibilidade) sem contraparte no DER original nem na 0001.
-- Simplificacao deliberada: `especialidades` fica como texto cru (a string
-- separada por virgula exatamente como veio do formulario), sem estruturar
-- em tabela propria -- revisitar se precisar filtrar/buscar por
-- especialidade individual no futuro.
-- -----------------------------------------------------------------------------
alter table public.artista
  add column especialidades text,
  add column portfolio_url text,
  add column video_url text,
  add column disponibilidade text
    check (disponibilidade is null or disponibilidade in (
      'fins_de_semana', 'durante_semana', 'noites', 'flexivel'
    ));

comment on column public.artista.especialidades is
  'Texto cru, separado por virgula, exatamente como digitado no campo "Especialidades" do formulario (Golden Master, Bloco 2). Sem contraparte no DER original -- coluna adicionada na 0003 (VSD26-13) so para nao perder o dado capturado na tela; nao existe tabela normalizada de especialidades.';

comment on column public.artista.portfolio_url is
  'Link de portfolio informado no formulario (Golden Master, Bloco 2, campo "Portfolio/link"). Sem contraparte no DER original -- coluna adicionada na 0003 (VSD26-13).';

comment on column public.artista.video_url is
  'Link de video de apresentacao informado no formulario (Golden Master, Bloco 2, campo "Link de video"). Sem contraparte no DER original -- coluna adicionada na 0003 (VSD26-13).';

comment on column public.artista.disponibilidade is
  'Disponibilidade para eventos, slug estavel (fins_de_semana | durante_semana | noites | flexivel) do <select> do formulario (Golden Master, Bloco 2). Opcional -- null quando o artista nao respondeu. Sem contraparte no DER original -- coluna adicionada na 0003 (VSD26-13).';


-- -----------------------------------------------------------------------------
-- B. Seed de categoria / bairro
-- PRESERVE: os 9 valores de ARTIST_CATEGORIES e os 8 de ARTIST_NEIGHBORHOODS
-- (src/data/filters.ts), ja usados hoje na busca publica (/artistas) --
-- mesmos rotulos, agora tambem como linhas reais em `public.categoria` /
-- `public.bairro`, para o <select> do /cadastro ter o que listar e para o
-- formulario conseguir resolver categoria_id/bairro_id no insert (lookup
-- por `nome`, feito em src/components/registration-form.tsx).
-- Idempotente via `on conflict (nome) do nothing` -- ambas as tabelas ja tem
-- UNIQUE em `nome` desde a 0001. latitude/longitude ficam null (nenhuma
-- coordenada real disponivel ainda).
-- -----------------------------------------------------------------------------
insert into public.categoria (nome) values
  ('Música'),
  ('Dança'),
  ('Teatro'),
  ('Artes Visuais'),
  ('Fotografia'),
  ('Artesanato'),
  ('Cultura Popular'),
  ('DJ'),
  ('Outros')
on conflict (nome) do nothing;

insert into public.bairro (nome, latitude, longitude) values
  ('Centro', null, null),
  ('Vila Rezende', null, null),
  ('Paulista', null, null),
  ('Piracicamirim', null, null),
  ('Santa Terezinha', null, null),
  ('Nova Piracicaba', null, null),
  ('Água Branca', null, null),
  ('Santa Rosa', null, null)
on conflict (nome) do nothing;


-- -----------------------------------------------------------------------------
-- C. Seed minimo de public.perfil (gap C do cabecalho acima)
-- `perfil.descricao` NAO tem UNIQUE constraint (so `perfil_id` e PK) -- por
-- isso a idempotencia aqui e via `where not exists`, nao `on conflict`.
-- -----------------------------------------------------------------------------
insert into public.perfil (descricao)
select 'artista'
where not exists (
  select 1 from public.perfil where descricao ilike 'artista'
);

comment on table public.perfil is
  'Catalogo de papeis de usuario. GAP admin ainda documentado no README (seed de descricao=''admin'' fica a cargo do Fabio). A partir da 0003 (VSD26-13) existe tambem 1 linha com descricao=''artista'', usada como perfil_id default de todo novo cadastro vindo de /cadastro -- sem ela, o insert em public.usuario no fluxo de signup falhava sempre (FK sem nenhuma linha para referenciar).';
