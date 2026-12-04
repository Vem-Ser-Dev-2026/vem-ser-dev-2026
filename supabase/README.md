# Supabase - Vem Ser Dev 2026

## Estado atual (atualizado em 02/12/2026)

As 4 migrations (`0001` a `0004`) ja foram aplicadas de verdade no projeto
Supabase `vemserdev2026` (org "Vem Ser Dev 2026"), coladas uma a uma no SQL
Editor do dashboard (sem `supabase link`/CLI nesta sessao). `.env.local`
local ja aponta pra esse projeto. O papel admin ja foi seedado
(`perfil.descricao = 'admin'`) e uma conta de teste foi vinculada a ele pra
validar a area administrativa.

**Achado real durante esse teste, ja corrigido no banco e no arquivo
`0001_init_cadastro_artista.sql`:** a policy `usuario_insert_owner` tinha uma
referencia de coluna ambigua (`perfil_id` dentro do subselect resolvia pra
`perfil.perfil_id` em vez de `usuario.perfil_id`), virando uma tautologia que
passou a bloquear (403) TODO cadastro novo assim que a linha admin foi
seedada. Ver o comentario no proprio SQL pra o detalhe completo. Se este
arquivo for reaplicado do zero em outro projeto Supabase, a versao corrigida
ja esta nele -- nao precisa de passo manual extra.

Tambem foi desligado o toggle **"Confirm email"** (Authentication > Sign In /
Providers) neste projeto, por decisao do Fabio -- sem isso, o plano gratuito
bloqueava novos cadastros rapido (rate limit de e-mail de confirmacao). Se
este projeto evoluir pra producao de verdade, vale reavaliar se confirmacao
de e-mail deveria voltar a ficar ligada.

## Migration 0002 - contato_mensagem (VSD26-15, /contato)

Tabela `public.contato_mensagem`, que guarda as mensagens enviadas pelo
formulario publico de `/contato`. RLS habilitado:

- **INSERT** liberado para `anon` e `authenticated` (`with check (true)`) --
  e um formulario de contato aberto, sem login.
- **SELECT/UPDATE/DELETE** restrito a admin, via a funcao `public.is_admin()`
  ja criada na migration 0001 (reaproveitada, nao redefinida aqui).
- Nao existe NENHUMA leitura publica -- diferente do cadastro de artista
  (que tem a view `artista_publico`), uma mensagem de contato e 100% privada
  mesmo para quem a enviou.

### Env vars novas necessarias (frontend, VSD26-15)

A partir desta história, o formulario de `/contato`
(`src/components/contact-form.tsx`) usa um client Supabase do navegador
(`src/lib/supabase/client.ts`, via `@supabase/supabase-js`) para inserir
direto na tabela `contato_mensagem`. Para isso funcionar de verdade (em
dev local e em produção), o Fabio precisa configurar duas env vars:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Onde configurar:

1. **Local**: criar/editar `.env.local` (na raiz do projeto, fora do git)
   com essas duas chaves, apontando para o projeto Supabase real.
2. **Vercel**: Project Settings -> Environment Variables -> adicionar as
   duas chaves (ambiente Production e Preview, no mínimo).

Enquanto essas env vars nao existirem, o formulario de `/contato` continua
renderizando normalmente (nada disso é exigido em build-time -- o client
Supabase so e construido em runtime, no clique do botao "Enviar mensagem").
O usuario so veria a mensagem genérica de erro ("Não foi possível enviar sua
mensagem. Tente novamente.") ao tentar enviar. Isso é esperado nesta sessao
e nao e bug desta implementacao -- cabe ao Fabio configurar as credenciais
reais do projeto Supabase quando for o momento.

## Env var adicional -- SEO (VSD26-22, nao e do Supabase)

`src/app/sitemap.ts`, `src/app/robots.ts` e o `metadataBase` do layout raiz
(`src/app/layout.tsx`) leem `NEXT_PUBLIC_SITE_URL` (via
`src/lib/site-url.ts`) para montar URLs absolutas. Sem essa env var, usam
`http://localhost:3000` como fallback -- correto em dev, mas errado em
producao. Configurar na Vercel (Production e Preview) assim que o dominio
real existir (depende da VSD26-5).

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
  **Ao criar o bucket, configurar tambem (campos "File size limit" e
  "Allowed MIME types" do proprio New bucket):** limite de tamanho (ex. 5MB)
  e tipos aceitos (`image/jpeg`, `image/png`, `image/webp`, `image/gif`).
  O formulario de cadastro (`registration-form.tsx`, VSD26-21) ja valida
  tipo/tamanho antes de enviar, mas essa checagem e so no navegador -- quem
  chamar a API do Storage direto (com a anon key) contorna, entao o limite
  real precisa estar configurado no bucket.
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

## Mapa Cultural (/mapa) -- por que Leaflet/OpenStreetMap, nao Google Maps

Decisao tomada com o Fabio em 04/12/2026, ao trocar o mapa decorativo de
`/mapa` por um mapa real (ver migration `0010_bairro_coordenadas.sql`,
`src/components/leaflet-map.tsx` e `src/components/cultural-map.tsx`).

**Por que Leaflet + tiles OpenStreetMap, e nao Google Maps:**

- Google Maps JavaScript API exige uma API key presa a um projeto Google
  Cloud com **billing habilitado** (cartao de credito cadastrado) -- mesmo
  usando so a cota gratuita mensal, a conta de billing precisa existir e
  ficar ativa.
- Este e um prototipo com entrega prevista para a Prefeitura Municipal de
  Piracicaba (solenidade em jan/fev 2027). Usar Google Maps significaria
  entregar pra prefeitura, junto com o projeto, a responsabilidade de criar
  e manter uma conta Google Cloud com cartao cadastrado so pra o mapa
  continuar funcionando -- custo/burocracia que nao existe hoje e que o
  Fabio decidiu evitar de proposito.
- Leaflet + OpenStreetMap nao pede API key, nao pede conta de billing, nao
  tem custo -- os tiles vem de `https://{s}.tile.openstreetmap.org/...`,
  servidos pela propria OpenStreetMap Foundation sob a licenca ODbL (dai a
  atribuicao `© OpenStreetMap contributors` obrigatoria, ja presente no
  `TileLayer`).

**Quando reavaliar:** se a prefeitura (ou o projeto, depois de virar algo
alem de prototipo) precisar especificamente de algo que o OSM nao oferece
--- Street View, imagem de satelite, ou branding Google Maps exigido por
quem for usar o sistema. Fora isso, nao ha motivo tecnico pra trocar: a
troca de provedor (Leaflet -> Google Maps) e um refactor de esforco
moderado -- troca `MapContainer`/`TileLayer`/`Marker`/`Popup` do
`react-leaflet` pelos equivalentes de `@react-google-maps/api`, mas
reaproveita a mesma logica de posicionamento (centroide do bairro + jitter
deterministico por slug, em `leaflet-map.tsx`).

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
