import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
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
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function HomePage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle();

  return (
    <PublicSiteLayout>
      <main className="flex-1">
        <Hero />
        {configReady ? (
          <>
            {website.features.intro && <Intro website={website} />}
            {website.features.villas && <Villas />}
            {website.features.packages && <Packages />}
            {website.features.events && <Events />}
            {website.features.gallery && <Gallery maxItems={8} />}
            {website.features.journal && <Journal />}
            {website.features.reviews && <Reviews />}
            {website.features.visit && <Visit website={website} />}
            {website.features.newsletter && <Newsletter />}
          </>
        ) : null}
      </main>
    </PublicSiteLayout>
  );
}
