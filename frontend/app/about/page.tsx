import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Intro } from "@/components/sections/Intro";
import {
  usePageTitle,
  useWebsiteConfig,
} from "@/components/site/WebsiteConfigProvider";

export default function AboutPage() {
  const website = useWebsiteConfig();
  usePageTitle("About");

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Intro website={website} showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
