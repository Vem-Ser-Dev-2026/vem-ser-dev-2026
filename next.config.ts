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
};

export default nextConfig;
