"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  listBairroNomes,
  listCategoriaNomes,
} from "@/lib/supabase/artistas-publicos";

// =============================================================================
// VSD26-13 -- /cadastro -- único client component desta história.
//
// Golden Master (https://prefeideadev.lovable.app/cadastro): página única com
// 3 cards visuais ("1. Identificação", "2. Sobre o seu trabalho", "3.
// Imagens") + botão "Enviar cadastro" -- NÃO é wizard, replicado literalmente
// (PRESERVE) abaixo nos 3 <fieldset> desta mesma <form>.
//
// O Golden Master nunca persistia nada de verdade (protótipo estático) --
// por isso ele não antecipa várias colunas que o schema real (0001/0002/0003)
// precisa. Os gaps foram resolvidos assim (decisões já tomadas, não
// reabertas aqui -- cada uma classificada como PRESERVE / REIMPLEMENT /
// MELHORIA_PROPOSTA em relação ao Golden Master):
//
// 1. REIMPLEMENT -- Conta de login. O Golden Master não tem campo de senha
//    nem cria conta; a RLS do schema real exige auth.uid() para inserir em
//    usuario/artista. Campo "Senha" (type=password, obrigatório,
//    minLength=8) adicionado ao lado do "E-mail" no Bloco 1, mesma seção
//    (sem 4º bloco). No submit: supabase.auth.signUp({ email, password })
//    primeiro. Se vier `session` (confirmação de e-mail desabilitada no
//    projeto Supabase), segue com os inserts na mesma função. Se NÃO vier
//    sessão (confirmação de e-mail exigida), para e mostra aviso -- ver
//    `renderAwaitingConfirmation` abaixo -- sem tentar inserir nada em
//    artista (não há auth.uid() ainda). LIMITAÇÃO CONHECIDA, fora de escopo
//    hoje: não há retomada automática do cadastro após a confirmação de
//    e-mail (o usuário teria que preencher tudo de novo) -- ver
//    supabase/README.md.
//
// 2. MELHORIA_PROPOSTA -- tipo_agente + cpf/cnpj. Radio "Tipo de cadastro:
//    Pessoa física / Pessoa jurídica" (obrigatório, default física) que
//    mostra condicionalmente CPF ou CNPJ, ambos obrigatórios quando
//    visíveis. Validação client-side é só de formato básico (11 dígitos
//    CPF / 14 dígitos CNPJ, só dígitos) -- sem dígito verificador completo.
//
// 3. MELHORIA_PROPOSTA -- telefone_publico. Checkbox "Tornar meu telefone
//    visível publicamente no meu perfil" ao lado do campo Telefone, default
//    desmarcado.
//
// 4. MELHORIA_PROPOSTA -- declaração de veracidade + LGPD. 2 checkboxes
//    obrigatórios antes do envio (sem contraparte no Golden Master, que não
//    tinha nenhum). `declaracao_veracidade_em`/`aceite_lgpd_em` recebem
//    `new Date().toISOString()` no momento do submit -- como os checkboxes
//    são `required`, o navegador já bloqueia o submit se algum estiver
//    desmarcado, então nesta função eles sempre chegam marcados.
//
// 5. MELHORIA_PROPOSTA -- drt (Bloco 2, opcional): "Registro profissional
//    (DRT), se tiver".
//
// 6. MELHORIA_PROPOSTA -- tempo_atuacao_anos (Bloco 2, opcional): "Há
//    quantos anos atua?".
//
// 7. MELHORIA_PROPOSTA -- atende_publico_infantil (Bloco 2, opcional):
//    checkbox "Atende público infantil?".
//
// 8. PRESERVE -- Categoria é N:N no schema (artista_categoria), mas a UI do
//    Golden Master é single-select -- mantido single-select aqui também
//    (não inventamos multi-seleção que o Golden Master não tem). No submit,
//    insere só 1 linha em artista_categoria para a categoria escolhida; o
//    schema já suporta expandir para multi-seleção no futuro sem migration
//    nova.
//
// 9/10. REIMPLEMENT -- Especialidades/Portfólio/Vídeo/Disponibilidade sem
//    coluna no schema até a 0002, e categoria/bairro sem nenhuma linha
//    seedada -- ambos resolvidos em
//    `supabase/migrations/0003_cadastro_campos_extra.sql` (colunas novas em
//    artista + seed idempotente de categoria/bairro). O <select> abaixo
//    busca os nomes reais de `categoria`/`bairro` (`listCategoriaNomes`/
//    `listBairroNomes`, mesmas tabelas) em vez de uma lista fixa -- reflete
//    categoria/bairro que o admin renomear, criar ou excluir. O submit
//    resolve categoria_id/bairro_id via lookup por `nome` nessas mesmas
//    tabelas (ver `resolveCategoriaEBairro`).
//
// 11. REIMPLEMENT -- "Redes sociais" é 1 campo de texto único no Golden
//    Master, mas `rede_social` é 1:N estruturada por plataforma. Se o campo
//    vier preenchido, insere 1 linha com `plataforma = 'outro'` e
//    `url` = o texto digitado, sem tentar adivinhar/parsear qual rede
//    social é.
//
// 12. Upload de imagens -- bucket `artistas` (Storage) ainda NÃO foi criado
//    pelo Fábio (passo manual, ver supabase/README.md). Implementado mesmo
//    assim -- vai falhar em runtime até o bucket existir, mesmo padrão já
//    aceito para /contato sem as env vars do Supabase. Erro de upload é
//    tratado separado do erro de insert nas tabelas: se os inserts de texto
//    funcionarem mas o upload falhar, ainda mostramos a tela de sucesso
//    (dado principal salvo), só com o aviso abaixo (texto exato pedido no
//    card):
//      "Cadastro salvo, mas não foi possível enviar as imagens agora — você
//      pode adicionar depois."
//
// 13. "Imagens dos trabalhos" (upload múltiplo, Bloco 3) -- gap fechado na
//    VSD26 que fecha os últimos gaps do cadastro (ver
//    supabase/migrations/0009_artista_servicos_e_portfolio.sql). O upload
//    para o Storage (path
//    `artistas/{artista_id}/trabalhos/{indice}-{nome-do-arquivo}`) agora é
//    seguido de um insert em `artista_imagem_trabalho` (artista_id, path,
//    ordem) para cada arquivo enviado com sucesso -- mesmo tratamento
//    "melhor esforço" que o resto do Bloco 3 (falha no insert soma ao
//    mesmo aviso que falha de upload, não derruba o cadastro).
// =============================================================================

type SubmitStatus =
  | "idle"
  | "loading"
  | "success"
  | "awaiting_confirmation"
  | "error";

type TipoAgente = "pessoa_fisica" | "pessoa_juridica";

const DISPONIBILIDADE_OPTIONS: { value: string; label: string }[] = [
  { value: "fins_de_semana", label: "Finais de semana" },
  { value: "durante_semana", label: "Durante a semana" },
  { value: "noites", label: "Noites" },
  { value: "flexivel", label: "Flexível" },
];

const MAX_IMAGENS_TRABALHO = 10;

// VSD26-21: `accept="image/*"` no <input> é só um filtro do seletor de
// arquivos do SO -- não impede escolher "todos os arquivos" e selecionar
// qualquer coisa, nem limita tamanho. Por isso o tipo/tamanho real de cada
// arquivo é checado aqui, antes de qualquer tentativa de upload.
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function validarImagem(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return `tipo de arquivo não aceito (${file.type || "desconhecido"})`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `arquivo maior que ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB`;
  }
  return null;
}

const GENERIC_ERROR_MESSAGE =
  "Não foi possível concluir seu cadastro. Tente novamente.";

// AJUSTE (pós code review, Chun-Li, VSD26-19): erros que acontecem DEPOIS do
// `auth.signUp` já ter criado a conta (perfil_id, usuario, artista,
// artista_categoria) usam esta mensagem específica em vez da genérica --
// sem isso, a pessoa tentaria de novo com o mesmo e-mail e só veria o
// signup falhar por e-mail já cadastrado, sem entender o motivo. A
// correção de verdade (cleanup automático da conta órfã) exige rotina
// server-side com chave de admin, que não pode rodar no client -- fora de
// escopo de hoje, virou item de backlog separado (VSD26-19).
function contaCriadaErrorMessage(enderecoEmail: string): string {
  return `Sua conta foi criada, mas não conseguimos salvar seu cadastro agora. Você pode tentar se cadastrar novamente (se preferir, com outro e-mail) ou entrar em contato conosco informando o e-mail ${enderecoEmail} para resolvermos manualmente.`;
}

// Mitigação sem infra nova para o mesmo cenário (VSD26-19): quem já caiu no
// caso acima (conta criada, cadastro não salvo) e tenta de novo com o mesmo
// e-mail recebe do signUp um erro de "e-mail já cadastrado" -- sem esta
// checagem, essa pessoa só veria a GENERIC_ERROR_MESSAGE, sem entender por
// que nem o que fazer, e tentaria de novo indefinidamente.
function isEmailJaCadastradoError(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "user_already_exists" ||
    (error.message ?? "").toLowerCase().includes("already registered")
  );
}

function emailJaCadastradoErrorMessage(enderecoEmail: string): string {
  return `Este e-mail (${enderecoEmail}) já tem uma conta criada. Se você já tentou se cadastrar antes e não recebeu confirmação, entre em contato conosco informando esse e-mail para resolvermos manualmente.`;
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function RegistrationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const trabalhosInputRef = useRef<HTMLInputElement>(null);

  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [tipoAgente, setTipoAgente] = useState<TipoAgente>("pessoa_fisica");
  const [nomeArtisticoEnviado, setNomeArtisticoEnviado] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState(GENERIC_ERROR_MESSAGE);
  const [categoriaOptions, setCategoriaOptions] = useState<string[]>([]);
  const [bairroOptions, setBairroOptions] = useState<string[]>([]);

  // Opções dos <select> abaixo vêm de `categoria`/`bairro` (mesmas tabelas
  // que o submit já consulta por nome, ver `resolveCategoriaEBairro` na
  // nota 9/10 acima) em vez da lista fixa antiga em `@/data/filters` -- se o
  // admin renomear/criar/excluir uma categoria ou bairro, o formulário
  // reflete isso sem precisar de deploy.
  useEffect(() => {
    listCategoriaNomes().then(setCategoriaOptions);
    listBairroNomes().then(setBairroOptions);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Mesma defesa em profundidade contra duplo-submit usada em
    // contact-form.tsx.
    if (status === "loading") return;

    setStatus("loading");
    setWarnings([]);
    setErrorMessage(GENERIC_ERROR_MESSAGE);

    // true a partir do momento em que `auth.signUp` confirma a criação da
    // conta (com `session`) -- usada pelo catch geral e pelos passos
    // seguintes para decidir qual mensagem de erro mostrar (ver
    // `contaCriadaErrorMessage` acima).
    let contaCriada = false;

    const formData = new FormData(event.currentTarget);

    const nomeArtistico = String(formData.get("nome_artistico") ?? "").trim();
    const nomeCompleto = String(formData.get("nome_completo") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const telefone = String(formData.get("telefone") ?? "").trim();
    const telefonePublico = formData.get("telefone_publico") === "on";
    const categoriaNome = String(formData.get("categoria") ?? "");
    const bairroNome = String(formData.get("bairro") ?? "");
    const cpfDigits = onlyDigits(String(formData.get("cpf") ?? ""));
    const cnpjDigits = onlyDigits(String(formData.get("cnpj") ?? ""));
    const resumo = String(formData.get("resumo") ?? "").trim();
    const especialidades = String(formData.get("especialidades") ?? "").trim();
    const redesSociais = String(formData.get("redes_sociais") ?? "").trim();
    const portfolioUrl = String(formData.get("portfolio_url") ?? "").trim();
    const videoUrl = String(formData.get("video_url") ?? "").trim();
    const disponibilidade = String(formData.get("disponibilidade") ?? "").trim();
    const drt = String(formData.get("drt") ?? "").trim();
    const tempoAtuacaoRaw = String(formData.get("tempo_atuacao_anos") ?? "").trim();
    const tempoAtuacaoAnos = tempoAtuacaoRaw === "" ? null : Number(tempoAtuacaoRaw);
    const atendePublicoInfantil = formData.get("atende_publico_infantil") === "on";
    const declaracaoVeracidade = formData.get("declaracao_veracidade") === "on";
    const aceiteLgpd = formData.get("aceite_lgpd") === "on";

    // Validação de formato básica (decisão 2) -- validação de dígito
    // verificador completo de CPF/CNPJ fica fora de escopo deste card.
    if (tipoAgente === "pessoa_fisica" && cpfDigits.length !== 11) {
      console.error("CPF inválido (esperado 11 dígitos):", cpfDigits.length);
      setStatus("error");
      return;
    }
    if (tipoAgente === "pessoa_juridica" && cnpjDigits.length !== 14) {
      console.error("CNPJ inválido (esperado 14 dígitos):", cnpjDigits.length);
      setStatus("error");
      return;
    }

    // Declarado fora do try/catch (não com `const` dentro dele) porque o
    // `catch` geral mais abaixo também precisa chamar `signOut` quando
    // `contaCriada` for true -- uma function declaration dentro de um bloco
    // `try` não fica visível no `catch` correspondente (blocos são escopos
    // próprios), e o client só é criado dentro do `try` (pode lançar se as
    // env vars do Supabase não estiverem configuradas).
    let supabase: ReturnType<typeof getSupabaseBrowserClient> | undefined;

    // VSD26-19 (versão pragmática, sem service-role/nova migration): se o
    // cadastro falhar depois do signUp já ter criado a conta, a pessoa
    // ficaria autenticada "pela metade" (login existe, artista não) --
    // aqui encerramos a sessão antes de mostrar o erro, pra não deixá-la
    // nesse estado quebrado.
    async function falharComContaCriada() {
      if (supabase) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error(
            "Erro ao encerrar sessão de conta órfã (signUp ok, cadastro falhou):",
            signOutError
          );
        }
      }
      setErrorMessage(contaCriadaErrorMessage(email));
      setStatus("error");
    }

    try {
      supabase = getSupabaseBrowserClient();

      // Resolve categoria_id/bairro_id ANTES de criar a conta de login --
      // se a migration 0003 (seed de categoria/bairro) ainda não tiver sido
      // aplicada no banco, falhamos aqui e evitamos criar uma conta de auth
      // "órfã" (sem linha em usuario/artista) por um problema que não é do
      // usuário.
      const [categoriaResult, bairroResult] = await Promise.all([
        supabase
          .from("categoria")
          .select("categoria_id")
          .eq("nome", categoriaNome)
          .maybeSingle(),
        supabase
          .from("bairro")
          .select("bairro_id")
          .eq("nome", bairroNome)
          .maybeSingle(),
      ]);

      if (
        categoriaResult.error ||
        !categoriaResult.data ||
        bairroResult.error ||
        !bairroResult.data
      ) {
        console.error(
          "Falha ao resolver categoria/bairro (migration 0003 aplicada?):",
          categoriaResult.error,
          bairroResult.error
        );
        setStatus("error");
        return;
      }

      const categoriaId = categoriaResult.data.categoria_id as number;
      const bairroId = bairroResult.data.bairro_id as number;

      // Passo 1 -- conta de login (decisão 1).
      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({ email, password });

      if (signUpError) {
        console.error("Erro no signUp:", signUpError);
        setErrorMessage(
          isEmailJaCadastradoError(signUpError)
            ? emailJaCadastradoErrorMessage(email)
            : GENERIC_ERROR_MESSAGE
        );
        setStatus("error");
        return;
      }

      if (!signUpData.session || !signUpData.user) {
        // Confirmação de e-mail exigida pelo projeto -- não há auth.uid()
        // ainda, não tentamos inserir nada em artista/usuario.
        setStatus("awaiting_confirmation");
        return;
      }

      const userId = signUpData.user.id;
      // A conta de Auth já existe a partir daqui -- qualquer falha abaixo
      // usa a mensagem específica (ver `contaCriadaErrorMessage`), não a
      // genérica.
      contaCriada = true;

      // Passo 2 -- perfil_id default (gap C documentado na migration 0003).
      const { data: perfilRow, error: perfilError } = await supabase
        .from("perfil")
        .select("perfil_id")
        .ilike("descricao", "artista")
        .maybeSingle();

      if (perfilError || !perfilRow) {
        console.error(
          "Falha ao resolver perfil_id default 'artista' (migration 0003 aplicada?):",
          perfilError
        );
        await falharComContaCriada();
        return;
      }

      // Passo 3 -- public.usuario (perfil público do usuário).
      const { error: usuarioError } = await supabase.from("usuario").insert({
        usuario_id: userId,
        email,
        perfil_id: perfilRow.perfil_id,
      });

      if (usuarioError) {
        console.error("Erro ao inserir usuario:", usuarioError);
        await falharComContaCriada();
        return;
      }

      // Passo 4 -- public.artista.
      const nowIso = new Date().toISOString();
      const { data: artistaRow, error: artistaError } = await supabase
        .from("artista")
        .insert({
          usuario_id: userId,
          bairro_id: bairroId,
          nome_artistico: nomeArtistico,
          nome_civil: nomeCompleto,
          tipo_agente: tipoAgente,
          cpf: tipoAgente === "pessoa_fisica" ? cpfDigits : null,
          cnpj: tipoAgente === "pessoa_juridica" ? cnpjDigits : null,
          telefone,
          telefone_publico: telefonePublico,
          tempo_atuacao_anos: tempoAtuacaoAnos,
          resumo: resumo || null,
          drt: drt || null,
          atende_publico_infantil: atendePublicoInfantil,
          declaracao_veracidade_em: declaracaoVeracidade ? nowIso : null,
          aceite_lgpd_em: aceiteLgpd ? nowIso : null,
          especialidades: especialidades || null,
          portfolio_url: portfolioUrl || null,
          video_url: videoUrl || null,
          disponibilidade: disponibilidade || null,
        })
        .select("artista_id")
        .single();

      if (artistaError || !artistaRow) {
        console.error("Erro ao inserir artista:", artistaError);
        await falharComContaCriada();
        return;
      }

      const artistaId = artistaRow.artista_id as number;

      // Passo 5 -- artista_categoria (decisão 8: single-select na UI, 1
      // linha no insert).
      const { error: categoriaLinkError } = await supabase
        .from("artista_categoria")
        .insert({ artista_id: artistaId, categoria_id: categoriaId });

      if (categoriaLinkError) {
        console.error("Erro ao vincular categoria:", categoriaLinkError);
        await falharComContaCriada();
        return;
      }

      // A partir daqui, o cadastro principal já está salvo. Redes sociais e
      // imagens são tratadas como "melhor esforço" -- falha aqui não
      // invalida o cadastro, só gera um aviso na tela de sucesso (mesmo
      // espírito do texto pedido no card para falha de upload).
      const newWarnings: string[] = [];

      // Passo 6 -- redes sociais (decisão 11, opcional).
      if (redesSociais) {
        const { error: redeSocialError } = await supabase
          .from("rede_social")
          .insert({
            artista_id: artistaId,
            plataforma: "outro",
            url: redesSociais,
          });

        if (redeSocialError) {
          console.error("Erro ao salvar redes sociais:", redeSocialError);
          newWarnings.push(
            "Cadastro salvo, mas não foi possível salvar suas redes sociais agora — você pode adicionar depois."
          );
        }
      }

      // Passo 7 -- imagens (decisão 12 + item 13 documentado no topo do
      // arquivo). Erro de upload nunca derruba o cadastro.
      let imagemFalhou = false;

      const fotoFile = fotoInputRef.current?.files?.[0] ?? null;
      if (fotoFile) {
        const fotoErro = validarImagem(fotoFile);
        if (fotoErro) {
          console.error("Foto de perfil rejeitada:", fotoErro);
          imagemFalhou = true;
        } else {
          const extensao = fotoFile.name.split(".").pop() || "jpg";
          const fotoPath = `artistas/${artistaId}/foto.${extensao}`;

          const { error: uploadFotoError } = await supabase.storage
            .from("artistas")
            .upload(fotoPath, fotoFile, { upsert: true });

          if (uploadFotoError) {
            console.error("Erro ao enviar foto de perfil:", uploadFotoError);
            imagemFalhou = true;
          } else {
            const { error: fotoPathError } = await supabase
              .from("artista")
              .update({ foto_path: fotoPath })
              .eq("artista_id", artistaId);

            if (fotoPathError) {
              console.error(
                "Foto enviada, mas falhou ao salvar foto_path:",
                fotoPathError
              );
              imagemFalhou = true;
            }
          }
        }
      }

      const trabalhosFiles = Array.from(
        trabalhosInputRef.current?.files ?? []
      );
      if (trabalhosFiles.length > MAX_IMAGENS_TRABALHO) {
        newWarnings.push(
          `Apenas as primeiras ${MAX_IMAGENS_TRABALHO} imagens de trabalho foram enviadas (limite do formulário).`
        );
      }

      const trabalhosParaEnviar = trabalhosFiles.slice(0, MAX_IMAGENS_TRABALHO);
      for (let i = 0; i < trabalhosParaEnviar.length; i += 1) {
        const file = trabalhosParaEnviar[i];

        const trabalhoErro = validarImagem(file);
        if (trabalhoErro) {
          console.error(`Imagem de trabalho ${i} rejeitada:`, trabalhoErro);
          imagemFalhou = true;
          continue;
        }

        const path = `artistas/${artistaId}/trabalhos/${i}-${file.name}`;

        const { error: uploadTrabalhoError } = await supabase.storage
          .from("artistas")
          .upload(path, file, { upsert: true });

        if (uploadTrabalhoError) {
          console.error(
            `Erro ao enviar imagem de trabalho ${i}:`,
            uploadTrabalhoError
          );
          imagemFalhou = true;
          continue;
        }

        // Migration 0009 -- grava o path no Storage em
        // artista_imagem_trabalho pra a tela pública/admin conseguirem
        // listar essas imagens de volta. Mesmo tratamento "melhor esforço"
        // do resto deste bloco: falha aqui soma ao mesmo aviso de upload,
        // sem derrubar o cadastro.
        const { error: imagemTrabalhoError } = await supabase
          .from("artista_imagem_trabalho")
          .insert({ artista_id: artistaId, path, ordem: i });

        if (imagemTrabalhoError) {
          console.error(
            `Erro ao salvar imagem de trabalho ${i} em artista_imagem_trabalho:`,
            imagemTrabalhoError
          );
          imagemFalhou = true;
        }
      }

      if (imagemFalhou) {
        newWarnings.push(
          "Cadastro salvo, mas não foi possível enviar as imagens agora — você pode adicionar depois."
        );
      }

      setWarnings(newWarnings);
      setNomeArtisticoEnviado(nomeArtistico);
      setStatus("success");
      formRef.current?.reset();
    } catch (err) {
      // Cobre, entre outros, o erro lançado por getSupabaseBrowserClient()
      // quando as env vars do Supabase ainda não estão configuradas. Se a
      // conta de Auth já tinha sido criada (`contaCriada`), usa a mensagem
      // específica em vez da genérica -- mesmo critério dos retornos acima.
      console.error("Erro inesperado ao enviar cadastro:", err);
      if (contaCriada) {
        await falharComContaCriada();
      } else {
        setErrorMessage(GENERIC_ERROR_MESSAGE);
        setStatus("error");
      }
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="space-y-4 rounded-3xl border border-border bg-card p-8 text-center shadow-soft sm:p-10"
      >
        <h2 className="font-heading text-2xl font-bold text-foreground">
          Cadastro enviado com sucesso!
        </h2>
        <p className="text-base text-muted-foreground">
          Obrigado, {nomeArtisticoEnviado}. Seu cadastro poderá passar por
          análise e aprovação antes de ficar visível publicamente.
        </p>
        {warnings.map((warning) => (
          <p
            key={warning}
            role="alert"
            className="rounded-xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent"
          >
            {warning}
          </p>
        ))}
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  if (status === "awaiting_confirmation") {
    return (
      <div
        role="status"
        className="space-y-4 rounded-3xl border border-border bg-card p-8 text-center shadow-soft sm:p-10"
      >
        <h2 className="font-heading text-2xl font-bold text-foreground">
          Conta criada!
        </h2>
        <p className="text-base text-muted-foreground">
          Confira seu e-mail para confirmar o acesso, depois volte aqui pra
          terminar seu cadastro.
        </p>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
      {/* 1. Identificação */}
      <fieldset className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <legend className="font-heading text-xl font-bold text-foreground">
          1. Identificação
        </legend>

        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nome_artistico"
              className="block text-sm font-medium text-foreground"
            >
              Nome artístico
            </label>
            <input
              id="nome_artistico"
              name="nome_artistico"
              type="text"
              required
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="nome_completo"
              className="block text-sm font-medium text-foreground"
            >
              Nome completo
            </label>
            <input
              id="nome_completo"
              name="nome_completo"
              type="text"
              required
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-foreground"
            >
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          {/* Decisão 1: campo de senha, ao lado do e-mail, mesma seção. */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-foreground"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="telefone"
              className="block text-sm font-medium text-foreground"
            >
              Telefone
            </label>
            <input
              id="telefone"
              name="telefone"
              type="tel"
              required
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
            {/* Decisão 3: visibilidade pública do telefone. */}
            <label className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="telefone_publico"
                className="h-4 w-4 rounded border-input-border"
              />
              Tornar meu telefone visível publicamente no meu perfil
            </label>
          </div>

          <div>
            <label
              htmlFor="categoria"
              className="block text-sm font-medium text-foreground"
            >
              Categoria artística
            </label>
            <select
              id="categoria"
              name="categoria"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            >
              <option value="" disabled>
                Selecione
              </option>
              {categoriaOptions.map((categoria) => (
                <option key={categoria} value={categoria}>
                  {categoria}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bairro"
              className="block text-sm font-medium text-foreground"
            >
              Bairro/região
            </label>
            <select
              id="bairro"
              name="bairro"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            >
              <option value="" disabled>
                Selecione
              </option>
              {bairroOptions.map((bairro) => (
                <option key={bairro} value={bairro}>
                  {bairro}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Decisão 2: tipo de cadastro + CPF/CNPJ condicional. */}
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <div>
            <span className="block text-sm font-medium text-foreground">
              Tipo de cadastro
            </span>
            <div className="mt-1.5 flex gap-4">
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="radio"
                  name="tipo_agente"
                  value="pessoa_fisica"
                  checked={tipoAgente === "pessoa_fisica"}
                  onChange={() => setTipoAgente("pessoa_fisica")}
                  className="h-4 w-4 border-input-border"
                />
                Pessoa física
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="radio"
                  name="tipo_agente"
                  value="pessoa_juridica"
                  checked={tipoAgente === "pessoa_juridica"}
                  onChange={() => setTipoAgente("pessoa_juridica")}
                  className="h-4 w-4 border-input-border"
                />
                Pessoa jurídica
              </label>
            </div>
          </div>

          {tipoAgente === "pessoa_fisica" ? (
            <div>
              <label
                htmlFor="cpf"
                className="block text-sm font-medium text-foreground"
              >
                CPF
              </label>
              <input
                id="cpf"
                name="cpf"
                type="text"
                inputMode="numeric"
                required
                placeholder="Somente números"
                className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="cnpj"
                className="block text-sm font-medium text-foreground"
              >
                CNPJ
              </label>
              <input
                id="cnpj"
                name="cnpj"
                type="text"
                inputMode="numeric"
                required
                placeholder="Somente números"
                className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
              />
            </div>
          )}
        </div>
      </fieldset>

      {/* 2. Sobre o seu trabalho (tudo opcional) */}
      <fieldset className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <legend className="font-heading text-xl font-bold text-foreground">
          2. Sobre o seu trabalho
        </legend>

        <div>
          <label
            htmlFor="resumo"
            className="block text-sm font-medium text-foreground"
          >
            Descrição profissional
          </label>
          <textarea
            id="resumo"
            name="resumo"
            rows={4}
            className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="especialidades"
              className="block text-sm font-medium text-foreground"
            >
              Especialidades (separadas por vírgula)
            </label>
            <input
              id="especialidades"
              name="especialidades"
              type="text"
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="redes_sociais"
              className="block text-sm font-medium text-foreground"
            >
              Redes sociais
            </label>
            <input
              id="redes_sociais"
              name="redes_sociais"
              type="text"
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="portfolio_url"
              className="block text-sm font-medium text-foreground"
            >
              Portfólio/link
            </label>
            <input
              id="portfolio_url"
              name="portfolio_url"
              type="url"
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="video_url"
              className="block text-sm font-medium text-foreground"
            >
              Link de vídeo
            </label>
            <input
              id="video_url"
              name="video_url"
              type="url"
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="disponibilidade"
              className="block text-sm font-medium text-foreground"
            >
              Disponibilidade para eventos
            </label>
            <select
              id="disponibilidade"
              name="disponibilidade"
              defaultValue=""
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            >
              <option value="">Prefiro não informar</option>
              {DISPONIBILIDADE_OPTIONS.map((opcao) => (
                <option key={opcao.value} value={opcao.value}>
                  {opcao.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="drt"
              className="block text-sm font-medium text-foreground"
            >
              Registro profissional (DRT), se tiver
            </label>
            <input
              id="drt"
              name="drt"
              type="text"
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="tempo_atuacao_anos"
              className="block text-sm font-medium text-foreground"
            >
              Há quantos anos atua?
            </label>
            <input
              id="tempo_atuacao_anos"
              name="tempo_atuacao_anos"
              type="number"
              min={0}
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                name="atende_publico_infantil"
                className="h-4 w-4 rounded border-input-border"
              />
              Atende público infantil?
            </label>
          </div>
        </div>
      </fieldset>

      {/* 3. Imagens */}
      <fieldset className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <legend className="font-heading text-xl font-bold text-foreground">
          3. Imagens
        </legend>

        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="foto"
              className="block text-sm font-medium text-foreground"
            >
              Foto de perfil
            </label>
            <input
              id="foto"
              name="foto"
              type="file"
              accept="image/*"
              ref={fotoInputRef}
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="trabalhos"
              className="block text-sm font-medium text-foreground"
            >
              Imagens dos trabalhos (até {MAX_IMAGENS_TRABALHO})
            </label>
            <input
              id="trabalhos"
              name="trabalhos"
              type="file"
              accept="image/*"
              multiple
              ref={trabalhosInputRef}
              className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>
      </fieldset>

      {/* Decisão 4: declaração de veracidade + LGPD, antes do envio. */}
      <div className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            name="declaracao_veracidade"
            required
            className="mt-0.5 h-4 w-4 rounded border-input-border"
          />
          Declaro que as informações fornecidas são verdadeiras.
        </label>
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            name="aceite_lgpd"
            required
            className="mt-0.5 h-4 w-4 rounded border-input-border"
          />
          Li e aceito os termos de uso e o tratamento dos meus dados conforme
          a LGPD.
        </label>
      </div>

      {status === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
      >
        {status === "loading" ? "Enviando..." : "Enviar cadastro"}
      </button>
    </form>
  );
}
