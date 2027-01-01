import { Navigate } from "react-router-dom";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Journal } from "@/components/sections/Journal";
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function JournalPage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle("Journal");

  if (!configReady) return null;
  if (!website.features.journal) return <Navigate to="/" replace />;

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Journal showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
