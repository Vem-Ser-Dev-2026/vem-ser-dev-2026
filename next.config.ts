import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Fotos reais de artista/evento vêm do Supabase Storage (bucket público)
    // em vez de /public -- precisa liberar o domínio pro next/image aceitar.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "vlrcroolwptsahkipnnr.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // VSD26-34 -- headers de seguranca basicos, aplicados a toda rota. Nao
  // dependem de nenhum dado por pagina, entao ficam fixos aqui em vez de em
  // cada route handler.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
