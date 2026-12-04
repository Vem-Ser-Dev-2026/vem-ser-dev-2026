import { Suspense } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroSection } from "@/components/sections/hero-section";
import { HowItWorksSection } from "@/components/sections/how-it-works-section";
import { FeaturedArtistsSection } from "@/components/sections/featured-artists-section";
import { BenefitsSection } from "@/components/sections/benefits-section";
import { ConnectionSection } from "@/components/sections/connection-section";

// "Talentos em destaque" busca artistas reais no Supabase em runtime -- com
// Cache Components, isso bloqueia o prerender estático da rota a menos que
// a rota vire explicitamente dinâmica (mesma solução já usada em
// admin/(protected)/layout.tsx para o mesmo tipo de bloqueio).
export const instant = false;

/**
 * Cada seção abaixo é um Server Component assíncrono próprio, buscando dado
 * real no Supabase. Achado via logs do Vercel (VSD26-43): sem um limite
 * `Suspense` individual, a tentativa de prerender da rota (que `instant =
 * false` não desliga -- só suprime o erro de validação de navegação
 * instantânea) aborta esses `fetch()` no meio do caminho, e em produção isso
 * podia derrubar a página inteira pra alguns visitantes. Cada seção ganha
 * seu próprio `Suspense`, pra uma não travar as outras e pro shell estático
 * poder ser servido na hora enquanto os dados reais chegam depois.
 */
export default function Home() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <Suspense fallback={null}>
          <HeroSection />
        </Suspense>
        <Suspense fallback={null}>
          <HowItWorksSection />
        </Suspense>
        <Suspense fallback={null}>
          <FeaturedArtistsSection />
        </Suspense>
        <Suspense fallback={null}>
          <BenefitsSection />
        </Suspense>
        <Suspense fallback={null}>
          <ConnectionSection />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
