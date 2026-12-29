import { NextResponse } from "next/server";

export const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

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
 * Forwards a public site request to the backend API and normalizes errors to
 * the `{ error }` shape the client components expect.
 */
export async function proxyPublicJson(
  path: string,
  init: RequestInit = {},
): Promise<NextResponse> {
  const url = `${BACKEND_API_URL}${path.startsWith("/") ? path : `/${path}`}`;
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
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

    if (response.ok) {
      return NextResponse.json(payload ?? { ok: true }, {
        status: response.status,
      });
    }

    const errorPayload = payload as ErrorPayload | null;
    const message = messageFromPayload(errorPayload);
    return NextResponse.json(
      {
        error: message ?? "Something went wrong. Please try again.",
        ...(errorPayload?.issues ? { issues: errorPayload.issues } : {}),
      },
      { status: response.status },
    );
  } catch (error) {
    console.error(`Public API proxy failed for ${path}:`, error);
    return NextResponse.json(
      { error: "Service is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
}
