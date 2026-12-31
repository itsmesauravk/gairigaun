import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Villas } from "@/components/sections/Villas";

export const metadata: Metadata = {
  title: "Villas",
  description:
    "Private garden villas at Gairigaun Eco Regency with verandas, valley views and room for couples, families and friends.",
};

export default function VillasPage() {
  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Villas showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
