import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Gallery } from "@/components/sections/Gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "A look at life at Gairigaun Eco Regency — villas, gardens, celebrations, nature and films from the hillside.",
};

export default function GalleryPage() {
  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Gallery showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
