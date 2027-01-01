import { Navigate } from "react-router-dom";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Villas } from "@/components/sections/Villas";
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function VillasPage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle("Villas");

  if (!configReady) return null;
  if (!website.features.villas) return <Navigate to="/" replace />;

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Villas showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
