import { API_BASE_URL, apiFetch } from "./client";

export { API_BASE_URL };

type ErrorPayload = {
  message?: string | string[];
  error?: string;
  issues?: unknown;
};

function messageFromPayload(payload: ErrorPayload | null): string | null {
  if (!payload) return null;
  if (Array.isArray(payload.message)) {
    return payload.message.join(", ");
  }
  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  if (typeof payload.error === "string" && payload.error.trim()) {
    return payload.error;
  }
  return null;
}

/**
 * Calls a public backend endpoint and normalizes backend errors to the
 * `{ error }` shape the client components expect.
 */
export async function publicApiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  try {
    const headers = new Headers(init.headers);
    if (!headers.has("Accept")) headers.set("Accept", "application/json");
    const response = await apiFetch(path, {
      cache: "no-store",
      ...init,
      headers,
    });

    if (response.ok) return response;

    let payload: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    const errorPayload = payload as ErrorPayload | null;
    const message = messageFromPayload(errorPayload);
    return new Response(
      JSON.stringify({
        error: message ?? "Something went wrong. Please try again.",
        ...(errorPayload?.issues ? { issues: errorPayload.issues } : {}),
      }),
      {
        status: response.status,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error(`Public API request failed for ${path}:`, error);
    return new Response(
      JSON.stringify({
        error: "Service is temporarily unavailable. Please try again shortly.",
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
