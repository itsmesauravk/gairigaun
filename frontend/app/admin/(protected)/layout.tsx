import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { AdminShell } from "@/components/admin/AdminShell";
import { loadAdminSession, type AuthUser } from "@/lib/auth/backend";
import {
  AdminSessionProvider,
  useAdminSession,
} from "@/lib/auth/session";

function AdminProtectedShell() {
  const { user } = useAdminSession();
  return (
    <AdminShell user={user}>
      <Outlet />
    </AdminShell>
  );
}

export default function AdminProtectedLayout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void loadAdminSession().then((sessionUser) => {
      if (!active) return;
      if (!sessionUser) {
        navigate("/admin/login?error=expired", { replace: true });
        return;
      }
      setUser(sessionUser);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-on-surface">
        <p className="type-label-md uppercase text-on-surface-variant">
          Loading workspace…
        </p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <AdminSessionProvider initialUser={user}>
      <AdminProtectedShell />
    </AdminSessionProvider>
  );
}
