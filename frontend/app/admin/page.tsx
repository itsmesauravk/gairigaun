import Link from "next/link";
import { activeClient } from "@/config/client";
import { site } from "@/lib/content";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

const sections = Object.entries(activeClient.features);

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-on-surface md:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-outline-variant/50 pb-7">
          <div>
            <p className="type-label-md uppercase text-secondary">Site admin</p>
            <h1 className="type-display-lg mt-2">{activeClient.displayName}</h1>
            <p className="type-body-sm mt-2 text-on-surface-variant">Manage the current client site.</p>
          </div>
          <Link href="/" className="type-label-md uppercase text-primary hover:underline">View client site →</Link>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-xs border border-outline-variant/50 bg-surface-lowest p-6 md:p-8">
            <p className="type-label-md uppercase text-secondary">Client profile</p>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div><dt className="type-label-sm uppercase text-on-surface-variant">Client ID</dt><dd className="type-title-md mt-1">{activeClient.id}</dd></div>
              <div><dt className="type-label-sm uppercase text-on-surface-variant">Phone</dt><dd className="type-title-md mt-1">{site.phone}</dd></div>
              <div><dt className="type-label-sm uppercase text-on-surface-variant">Email</dt><dd className="type-title-md mt-1">{site.email}</dd></div>
              <div><dt className="type-label-sm uppercase text-on-surface-variant">Address</dt><dd className="type-title-md mt-1">{site.address}</dd></div>
            </dl>
          </section>

          <section className="rounded-xs border border-outline-variant/50 bg-surface-lowest p-6 md:p-8">
            <p className="type-label-md uppercase text-secondary">Page sections</p>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {sections.map(([name, enabled]) => <li key={name} className="flex items-center justify-between rounded-xs bg-surface-low px-3 py-2"><span className="type-body-sm capitalize">{name}</span><span className={`type-label-sm uppercase ${enabled ? "text-primary" : "text-outline"}`}>{enabled ? "On" : "Off"}</span></li>)}
            </ul>
          </section>
        </div>

        <AdminDashboard />
      </div>
    </main>
  );
}
