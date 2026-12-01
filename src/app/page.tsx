import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroSection } from "@/components/sections/hero-section";
import { HowItWorksSection } from "@/components/sections/how-it-works-section";
import { FeaturedArtistsSection } from "@/components/sections/featured-artists-section";
import { BenefitsSection } from "@/components/sections/benefits-section";
import { ConnectionSection } from "@/components/sections/connection-section";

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
