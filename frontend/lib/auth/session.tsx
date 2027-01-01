import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { getAdminLandingPath } from "@/config/admin";
import { hasAnyPermission } from "@/lib/auth/permissions";
import { fetchCurrentUser, type AuthUser } from "@/lib/auth/backend";
import { isAdminUser } from "@/lib/auth/constants";

type AdminSessionContextValue = {
  user: AuthUser;
  refreshUser: () => Promise<void>;
};

const AdminSessionContext = createContext<AdminSessionContextValue | null>(
  null,
);

export function AdminSessionProvider({
  initialUser,
  children,
}: {
  initialUser: AuthUser;
  children: ReactNode;
}) {
  const [user, setUser] = useState(initialUser);

  const refreshUser = useCallback(async () => {
    const current = await fetchCurrentUser();
    if (current && isAdminUser(current)) {
      setUser(current);
    }
  }, []);

  const value = useMemo<AdminSessionContextValue>(
    () => ({ user, refreshUser }),
    [user, refreshUser],
  );

  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): AdminSessionContextValue {
  const context = useContext(AdminSessionContext);
  if (!context) {
    throw new Error("useAdminSession must be used inside AdminSessionProvider");
  }
  return context;
}

/**
 * Client-side equivalent of the former server guard: redirects to the first
 * accessible admin page when the user lacks every required permission.
 */
export function useRequireAdminPermission(
  required: readonly string[],
): AuthUser | null {
  const { user } = useAdminSession();
  const navigate = useNavigate();
  const allowed = hasAnyPermission(user, required);

  useEffect(() => {
    if (!allowed) {
      navigate(getAdminLandingPath(user), { replace: true });
    }
  }, [allowed, user, navigate]);

  return allowed ? user : null;
}
