import { Navigate } from "react-router-dom";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Packages } from "@/components/sections/Packages";
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function PackagesPage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle("Packages & Offers");

  if (!configReady) return null;
  if (!website.features.packages) return <Navigate to="/" replace />;

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Packages showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
