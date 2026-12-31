import type { Metadata } from "next";
import { PublicSiteLayout } from "@/components/layout/PublicSiteLayout";
import { Packages } from "@/components/sections/Packages";

export const metadata: Metadata = {
  title: "Packages & Offers",
  description:
    "Weekend escapes, team offsite days and family outings at Gairigaun Eco Regency — thoughtful packages with garden meals and quiet hillside views.",
};

export default function PackagesPage() {
  return (
    <PublicSiteLayout>
      <main className="flex-1 pt-20 md:pt-24">
        <Packages showViewMore={false} />
      </main>
    </PublicSiteLayout>
  );
}
