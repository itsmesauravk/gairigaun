import { useEffect } from "react";
import Link from "@/components/ui/AppLink";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AdminBrand } from "@/components/admin/AdminBrand";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { LoginForm } from "@/components/admin/LoginForm";
import { ShieldCheckIcon } from "@/components/ui/icons";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { activeClient } from "@/config/client";
import { loadAdminSession } from "@/lib/auth/backend";
import { safeAdminRedirect } from "@/lib/auth/constants";

const highlightIcons = ["shield", "leaf"] as const;

export default function AdminLoginPage() {
  const { login } = activeClient.admin;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeAdminRedirect(searchParams.get("next"));
  usePageTitle("Admin sign in");

  useEffect(() => {
    let active = true;
    void loadAdminSession().then((user) => {
      if (active && user) navigate(next, { replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate, next]);

  return (
    <main className="grid min-h-screen bg-background text-on-surface lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-primary px-12 py-14 text-on-primary lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full border border-on-primary/15"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full border border-on-primary/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/3 right-10 h-40 w-40 rounded-full bg-on-primary/5 blur-2xl"
        />
        <div className="relative">
          <div className="inline-flex rounded-xs bg-surface-lowest p-4 shadow-warm">
            <AdminBrand priority className="h-24 w-auto" />
          </div>
        </div>
        <div className="relative max-w-md">
          <p className="type-label-md uppercase text-on-primary/70">
            {login.eyebrow}
          </p>
          <h2 className="mt-4 font-serif text-4xl leading-tight font-medium">
            {login.title}
          </h2>
          <p className="type-body-md mt-5 text-on-primary/80">
            {login.description}
          </p>
          <ul className="type-body-sm mt-8 space-y-3 text-on-primary/80">
            {login.highlights.map((highlight, index) => (
              <li key={highlight} className="flex items-center gap-3">
                <AdminIcon
                  name={highlightIcons[index] ?? "leaf"}
                  className="h-4 w-4 shrink-0"
                />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
        <p className="type-label-sm relative uppercase text-on-primary/60">
          {login.footer}
        </p>
      </section>

      <section className="flex flex-col px-5 py-10 md:px-10 lg:py-14">
        <div className="flex w-full items-center justify-between lg:justify-end">
          <div className="flex items-center lg:hidden">
            <AdminBrand priority className="h-14 w-auto" />
          </div>
          <Link
            href="/"
            className="type-label-sm uppercase text-on-surface-variant transition-colors hover:text-primary"
          >
            ← Site
          </Link>
        </div>

        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-sm py-10">
            <p className="type-label-md uppercase text-secondary">
              Admin workspace
            </p>
            <h1 className="type-display-lg mt-2">Sign in</h1>
            <p className="type-body-md mt-3 text-on-surface-variant">
              Use your staff account to open the admin workspace. We email a
              one-time code to finish each sign-in.
            </p>

            <LoginForm />

            <div className="mt-8 flex items-start gap-3 border-t border-outline-variant/60 pt-6">
              <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-outline" />
              <p className="type-body-sm text-on-surface-variant">
                Protected area. Access is limited to authorized staff. If you
                need an account, contact your workspace administrator.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
