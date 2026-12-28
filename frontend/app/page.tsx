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
import { activeClient } from "@/config/client";

export default function Home() {
  return (
    <SiteActionsProvider>
      <div id="top">
        <Header />
        <main>
          <Hero />
          {activeClient.features.intro && <Intro />}
          {activeClient.features.villas && <Villas />}
          {activeClient.features.packages && <Packages />}
          {activeClient.features.events && <Events />}
          {activeClient.features.gallery && <Gallery />}
          {activeClient.features.journal && <Journal />}
          {activeClient.features.reviews && <Reviews />}
          {activeClient.features.visit && <Visit />}
          {activeClient.features.newsletter && <Newsletter />}
        </main>
        <Footer />
        <WhatsAppConcierge />
      </div>
    </SiteActionsProvider>
  );
}
