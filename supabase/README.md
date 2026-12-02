# Supabase - Vem Ser Dev 2026

## Estado atual desta sessao

Este projeto ainda NAO tem o Supabase CLI linkado a um projeto remoto nesta
sessao (sem `.env.local`, sem `supabase link`, sem credenciais). A migration
em `supabase/migrations/0001_init_cadastro_artista.sql` foi gerada e validada
apenas como arquivo - ela nao foi aplicada em nenhum banco real.

## Como aplicar a migration

Duas formas, dependendo do que estiver disponivel quando alguem for aplicar:

1. **Supabase CLI (preferido, se o projeto estiver linkado):**
   ```bash
   supabase link --project-ref <ref-do-projeto>
   supabase db push
   ```

2. **SQL Editor do dashboard (sem CLI linkado):**
   - Abrir o projeto no dashboard do Supabase.
   - SQL Editor -> New query.
   - Colar o conteudo integral de
     `supabase/migrations/0001_init_cadastro_artista.sql` e executar.
   - Confirmar que todas as tabelas, triggers, funcoes e policies foram
     criadas sem erro (o script e idempotente para `create or replace
     function`, mas as `create table`/`create policy` vao falhar se rodado
     duas vezes sem um `drop` antes - normal para uma migration inicial).

## O que falta manualmente (fora do escopo desta migration)

- **Bucket de Storage para fotos de artista.** A coluna
  `artista.foto_path` so guarda o path do objeto; o bucket em si (ex.
  `artistas`) precisa ser criado via dashboard (Storage -> New bucket) ou
  `supabase storage` CLI, com as policies de acesso adequadas (upload pelo
  proprio dono, leitura publica se o artista estiver aprovado - mesma regra
  aplicada em `artista.status = 'aprovado'`). Nao criado aqui porque Storage
  nao se configura por SQL de migration.
- **Seed do papel admin em `perfil`.** A migration cria a tabela `perfil`
  vazia (nenhuma linha inserida) e as policies de RLS usam a convencao
  `perfil.descricao ilike 'admin'` (via a funcao `public.is_admin()`) como
  placeholder para identificar quem e admin. Ate existir uma linha real em
  `perfil` com `descricao = 'admin'` **e** algum usuario com `usuario.perfil_id`
  apontando para ela, ninguem consegue agir como admin no sistema (nenhuma
  aprovacao de artista, nenhuma leitura de `historico_analise`). Isso e uma
  decisao de produto/seed que fica para o Fabio confirmar - a migration
  deliberadamente nao inventa esse dado.
- **Fluxo de signup (auth.users -> public.usuario).** Esta migration so cria
  a tabela `public.usuario` e as policies que permitem o proprio usuario
  inserir sua linha depois que o Supabase Auth criar o registro em
  `auth.users`. Nao existe aqui nenhum trigger `on_auth_user_created` nem
  Edge Function fazendo isso automaticamente - isso e responsabilidade da
  implementacao da tela/fluxo de cadastro (etapa seguinte do pipeline).

## Correcao pos security review (bloqueio do Zangief)

A primeira versao desta migration tinha uma policy (`artista_select_public_aprovado`)
que liberava a LINHA INTEIRA da tabela `artista` para `anon`/`authenticated`
quando `status = 'aprovado'` - incluindo `cpf`, `cnpj`, `nome_civil`,
`aprovado_por` e `telefone` cru. Isso permitia a qualquer um com a anon key
ler esses dados sensiveis direto pela REST API, sem login (achado bloqueante,
LGPD). Corrigido:

- A policy publica foi removida da tabela base `artista`. A tabela base so e
  legivel direto por quem e dono da linha ou por admin.
- Leitura publica passou a ser so pela view `public.artista_publico`, que
  expoe apenas colunas seguras (sem cpf/cnpj/nome_civil/aprovado_por/
  motivo_status/usuario_id) e so mostra o telefone quando o proprio artista
  marcou `telefone_publico = true`.
- As policies de leitura publica de `rede_social`, `artista_categoria` e
  `artista_subcategoria` foram ajustadas para checar essa view em vez da
  tabela base (senao quebrariam, sempre vazias, depois da policy publica
  removida).
- `public.is_admin()` teve o EXECUTE revogado de `PUBLIC` e concedido so a
  `authenticated`, pra fechar a enumeracao de quem e admin via RPC anonimo.

Divergencia sinalizada para revisao: a orientacao original pedia a view com
`security_invoker = true`. A migration usa `security_invoker = false` (o
default) de forma deliberada, porque `true` nao funciona aqui - ver a nota
tecnica longa dentro do SQL (secao "VIEW publica" em
`0001_init_cadastro_artista.sql`). Resumo: com `security_invoker = true` e a
policy publica removida da tabela base, a view ficaria sempre vazia pra
visitante anonimo; e se mantivessemos uma policy publica de linha na tabela
base para a view funcionar, reabriria uma variante do mesmo vazamento para
usuarios logados (porque GRANT de coluna no Postgres nao e condicionado por
linha). Se a revisao de seguranca quiser outra solucao (ex. SECURITY DEFINER
function em vez de view), e so pedir o ajuste.

## Decisoes de arquitetura aplicadas na migration

Ver o cabecalho e os comentarios inline de
`supabase/migrations/0001_init_cadastro_artista.sql` para o detalhe de cada
decisao (classificadas como `PRESERVE`, `REIMPLEMENT` ou
`MELHORIA_PROPOSTA` em relacao ao DER MySQL original). Resumo rapido:

- Autenticacao via Supabase Auth (e-mail/senha) - sem `senha_hash` proprio.
- `foto` (BLOB) -> `foto_path text` (Supabase Storage).
- ENUMs -> `CHECK` constraint sobre `text`.
- RLS habilitado em toda tabela do schema `public` criada aqui (nao so nas
  quatro tabelas citadas literalmente no card), com policies de leitura
  publica para dado de referencia e para artista aprovado.
- Protecao coluna-a-coluna (`status`/`motivo_status`/`aprovado_por` em
  `artista`; `perfil_id` em `usuario`) implementada via trigger `BEFORE
  UPDATE`, porque RLS no Postgres e por linha, nao por coluna.
