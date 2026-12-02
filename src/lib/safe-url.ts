// Achado do gate de segurança (02/12/2026): portfolio_url, video_url e
// rede_social.url sao texto livre preenchido por qualquer visitante
// anonimo em /cadastro (sem CHECK de esquema no banco, e type="url" no
// <input> so valida sintaxe -- "javascript:..." passa). Renderizar isso
// direto como href de <a> permite XSS contra quem clicar (ex. o admin
// revisando o cadastro em /admin/artistas/[id]). Validar o esquema no
// momento de renderizar como link, nao so na entrada -- qualquer tela
// futura que leia essa mesma coluna precisa do mesmo cuidado.
export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
