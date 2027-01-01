/**
 * In production the API is served from the same origin through a rewrite
 * (see vercel.json), so session cookies stay first-party. In development it
 * defaults to the local NestJS server.
 */
const configuredBaseUrl =
  import.meta.env.VITE_BACKEND_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? "" : "http://localhost:3000");

/** Base URL of the NestJS backend API (browser-visible). */
export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, "");

/** Builds an absolute backend API URL from a path such as `/api/events`. */
export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

/**
 * Resolves backend media/config paths (`/api/media/...`) against the backend
 * origin while leaving site-local assets (`/images/...`) untouched.
 */
export function resolveAssetUrl(value: string): string {
  if (!value) return value;
  if (value.startsWith("/api/")) return apiUrl(value);
  return value;
}

/**
 * Fetch wrapper for backend requests. Sends the httpOnly auth cookies so the
 * browser session works across the frontend and API origins.
 */
export function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(apiUrl(path), {
    credentials: "include",
    ...init,
  });
}
