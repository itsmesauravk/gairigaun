import { NextRequest, NextResponse } from "next/server";
import { refreshWithBackend, type AuthSession } from "./backend";
import { ACCESS_COOKIE, REFRESH_COOKIE, isAdminUser } from "./constants";
import { applyAuthCookies, clearAuthCookies } from "./cookies";

const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

/**
 * Proxies an authenticated admin request to the backend, refreshing the
 * access token once if it has expired. Cookies are rotated transparently.
 */
export async function proxyAdminRequest(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!accessToken) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  let body: ArrayBuffer | undefined;
  if (hasBody) {
    try {
      body = await request.arrayBuffer();
    } catch {
      return NextResponse.json(
        { message: "Could not read the request body." },
        { status: 400 },
      );
    }
  }
  const contentType = request.headers.get("content-type");

  const forward = (token: string) =>
    fetch(`${BACKEND_API_URL}${backendPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(contentType ? { "Content-Type": contentType } : {}),
      },
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

  try {
    let response = await forward(accessToken);
    let refreshedTokens: AuthSession | null = null;

    if (response.status === 401) {
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
      if (refreshToken) {
        const refreshResult = await refreshWithBackend(refreshToken);
        if (refreshResult.ok && isAdminUser(refreshResult.data.user)) {
          refreshedTokens = refreshResult.data;
          response = await forward(refreshResult.data.accessToken);
        }
      }
    }

    if (response.status === 401) {
      return clearAuthCookies(
        NextResponse.json(
          { message: "Your session has expired. Please sign in again." },
          { status: 401 },
        ),
      );
    }

    let payload: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    const nextResponse =
      response.status === 204
        ? new NextResponse(null, { status: 204 })
        : NextResponse.json(payload ?? { ok: response.ok }, {
            status: response.status,
          });

    return refreshedTokens
      ? applyAuthCookies(nextResponse, refreshedTokens)
      : nextResponse;
  } catch (error) {
    console.error(`Admin API proxy failed for ${backendPath}:`, error);
    return NextResponse.json(
      { message: "Service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
