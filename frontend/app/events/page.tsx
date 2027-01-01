import { Navigate } from "react-router-dom";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Events } from "@/components/sections/Events";
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function EventsPage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle("Events");

  if (!configReady) return null;
  if (!website.features.events) return <Navigate to="/" replace />;

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Events showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
