type ErrorPayload = {
  message?: string | string[];
  error?: string;
};

export const ADMIN_LOGOUT_REDIRECT = "/api/auth/logout?reason=expired";

/** Clears the admin session and sends the browser to the login page. */
export function redirectToAdminLogout(): void {
  if (typeof window !== "undefined") {
    window.location.replace(ADMIN_LOGOUT_REDIRECT);
  }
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
 * Calls the authenticated BFF proxy under /api/admin. The proxy attaches the
 * access token, refreshes it when needed, and returns backend responses as-is.
 */
export async function adminFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const normalized = path.replace(/^\/+/, "");
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api/admin/${normalized}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });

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
