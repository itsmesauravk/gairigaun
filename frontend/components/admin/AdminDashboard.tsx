"use client";

import { SiteActionsProvider, useSiteActions } from "@/components/site/SiteActions";
import { Button } from "@/components/ui/Button";

function AdminTools() {
  const { openPackageManager } = useSiteActions();

  return (
    <section className="mt-6 rounded-xs border border-outline-variant/50 bg-surface-lowest p-6 md:p-8">
      <p className="type-label-md uppercase text-secondary">Content tools</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="type-headline-sm">Packages</h2>
          <p className="type-body-sm mt-1 text-on-surface-variant">Review and edit the package cards shown on the client site.</p>
        </div>
        <Button variant="primary" size="md" onClick={openPackageManager}>Manage packages</Button>
      </div>
    </section>
  );
}

export function AdminDashboard() {
  return <SiteActionsProvider><AdminTools /></SiteActionsProvider>;
}
