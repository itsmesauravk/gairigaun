import { apiFetch } from "@/lib/api/client";
import { logoutWithBackend, refreshAdminSession } from "@/lib/auth/backend";

type ErrorPayload = {
  message?: string | string[];
  error?: string;
};

export const ADMIN_LOGOUT_REDIRECT = "/admin/login?error=expired";

/** Clears the admin session and sends the browser to the login page. */
export function redirectToAdminLogout(): void {
  if (typeof window === "undefined") return;
  void logoutWithBackend().finally(() => {
    window.location.replace(ADMIN_LOGOUT_REDIRECT);
  });
}

export class AdminApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

function errorMessage(payload: ErrorPayload | null, fallback: string): string {
  if (!payload) return fallback;
  if (Array.isArray(payload.message)) {
    return payload.message.join(", ");
  }
  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  if (typeof payload.error === "string" && payload.error.trim()) {
    return payload.error;
  }
  return fallback;
}

/**
 * Maps frontend admin paths onto the backend API (mirrors the former Next
 * BFF route): team resources live at `/api/admins`, `/api/roles` and
 * `/api/permissions`, while `profile` maps to `/api/auth/me`.
 */
function resolveBackendPath(path: string): string {
  const trimmed = path.replace(/^\/+/, "");
  const queryIndex = trimmed.indexOf("?");
  const pathname = queryIndex >= 0 ? trimmed.slice(0, queryIndex) : trimmed;
  const search = queryIndex >= 0 ? trimmed.slice(queryIndex) : "";
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] === "profile" && segments.length === 1) {
    return `/api/auth/me${search}`;
  }

  if (segments[0] === "team") {
    const resource = segments[1];
    if (
      resource === "admins" ||
      resource === "roles" ||
      resource === "permissions"
    ) {
      const rest = segments
        .slice(2)
        .map(encodeURIComponent)
        .join("/");
      return `/api/${resource}${rest ? `/${rest}` : ""}${search}`;
    }
  }

  return `/api/admin/${segments.map(encodeURIComponent).join("/")}${search}`;
}

function requestBackend(
  backendPath: string,
  init: RequestInit,
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (
    init.body &&
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  return apiFetch(backendPath, {
    ...init,
    headers,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });
}

async function requestWithRefresh(
  backendPath: string,
  init: RequestInit,
): Promise<Response> {
  let response = await requestBackend(backendPath, init);
  if (response.status !== 401) return response;

  const user = await refreshAdminSession();
  if (!user) return response;

  response = await requestBackend(backendPath, init);
  if (response.status === 401) {
    await logoutWithBackend();
  }
  return response;
}

/** Sends an authenticated multipart/other upload to a backend API path. */
export function adminUpload(
  backendPath: string,
  formData: FormData,
): Promise<Response> {
  return requestWithRefresh(backendPath, {
    method: "POST",
    body: formData,
  });
}

/**
 * Calls the authenticated backend API using the httpOnly session cookies.
 * Expired access tokens are refreshed once and the request is retried.
 */
export async function adminFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const backendPath = resolveBackendPath(path);
  const response = await requestWithRefresh(backendPath, init);

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      redirectToAdminLogout();
    }
    throw new AdminApiError(
      errorMessage(
        payload as ErrorPayload | null,
        `Request failed (${response.status}). Please try again.`,
      ),
      response.status,
    );
  }

  return payload as T;
}

export function getAdminErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
