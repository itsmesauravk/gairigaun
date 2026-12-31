import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Events } from "@/components/sections/Events";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Explore upcoming garden brunches, long-table dinners, festivals and private celebrations at Gairigaun Eco Regency.",
};

export default function EventsPage() {
  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Events showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
