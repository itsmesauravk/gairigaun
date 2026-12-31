import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Journal } from "@/components/sections/Journal";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Stories of the land, the kitchen and the people who make Gairigaun feel like home.",
};

export default function JournalPage() {
  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Journal showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
