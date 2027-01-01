import Link from "@/components/ui/AppLink";
import { AdminContentView } from "@/components/admin/AdminContentView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { buttonStyles } from "@/components/ui/Button";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const contentPagePermissions = [
  "content.view",
  "content.publish",
  "content.events.view",
  "content.gallery.view",
  "content.journal.view",
  "content.reviews.view",
  "content.newsletter.view",
  "settings.view",
] as const;

export default function AdminContentPage() {
  usePageTitle("Content");
  const user = useRequireAdminPermission(contentPagePermissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manage"
        title="Content"
        description="Control which sections appear on the client site and manage events, gallery, journal, reviews and newsletter subscribers."
        actions={
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Preview site
          </Link>
        }
      />
      <AdminContentView currentUser={user} />
    </div>
  );
}
