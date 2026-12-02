// URL base do site -- usada por metadataBase (layout raiz), sitemap.ts e
// robots.ts. O dominio real de producao ainda nao existe (depende da
// VSD26-5, conexao do projeto com a Vercel, que segue em Backlog): por isso
// e lida de uma env var, nunca um dominio adivinhado. O fallback e sempre
// localhost, so para desenvolvimento.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
