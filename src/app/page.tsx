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

export default function Home() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <HeroSection />
        <HowItWorksSection />
        <FeaturedArtistsSection />
        <BenefitsSection />
        <ConnectionSection />
      </main>
      <SiteFooter />
    </>
  );
}
