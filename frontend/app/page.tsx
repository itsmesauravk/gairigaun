import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Events } from "@/components/sections/Events";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { Intro } from "@/components/sections/Intro";
import { Journal } from "@/components/sections/Journal";
import { Newsletter } from "@/components/sections/Newsletter";
import { Packages } from "@/components/sections/Packages";
import { Reviews } from "@/components/sections/Reviews";
import { Villas } from "@/components/sections/Villas";
import { Visit } from "@/components/sections/Visit";
import { SiteActionsProvider } from "@/components/site/SiteActions";
import { WhatsAppConcierge } from "@/components/site/WhatsAppConcierge";
import { getWebsiteConfig } from "@/lib/site-config/get-website-config";

export default async function Home() {
  const website = await getWebsiteConfig();

  return (
    <SiteActionsProvider>
      <div id="top">
        <Header />
        <main>
          <Hero />
          {website.features.intro && <Intro website={website} />}
          {website.features.villas && <Villas />}
          {website.features.packages && <Packages />}
          {website.features.events && <Events />}
          {website.features.gallery && <Gallery />}
          {website.features.journal && <Journal />}
          {website.features.reviews && <Reviews />}
          {website.features.visit && <Visit website={website} />}
          {website.features.newsletter && <Newsletter />}
        </main>
        <Footer />
        <WhatsAppConcierge />
      </div>
    </SiteActionsProvider>
  );
}
