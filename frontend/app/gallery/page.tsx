import { Navigate } from "react-router-dom";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Gallery } from "@/components/sections/Gallery";
import {
  usePageTitle,
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";

export default function GalleryPage() {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  usePageTitle("Gallery");

  if (!configReady) return null;
  if (!website.features.gallery) return <Navigate to="/" replace />;

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Gallery showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
