import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Intro } from "@/components/sections/Intro";
import { getWebsiteConfig } from "@/lib/site-config/get-website-config";

export const metadata: Metadata = {
  title: "About",
  description:
    "The story of Gairigaun Eco Regency — a garden retreat in the quiet hills of Chandragiri, Kathmandu.",
};

export default async function AboutPage() {
  const website = await getWebsiteConfig();

  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Intro website={website} showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
