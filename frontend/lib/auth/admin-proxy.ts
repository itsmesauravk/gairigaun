import { NextRequest, NextResponse } from "next/server";
import { refreshWithBackend, type AuthSession } from "./backend";
import { ACCESS_COOKIE, REFRESH_COOKIE, isAdminUser } from "./constants";
import { applyAuthCookies, clearAuthCookies } from "./cookies";

const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

/**
 * Rotates a refresh token and verifies the resulting session still belongs to
 * an admin user. Returns null when the session cannot be renewed.
 */
export async function refreshAdminSession(
  refreshToken: string | undefined,
): Promise<AuthSession | null> {
  if (!refreshToken) return null;
  const refreshResult = await refreshWithBackend(refreshToken);
  if (!refreshResult.ok || !isAdminUser(refreshResult.data.user)) {
    return null;
  }
  return refreshResult.data;
}

/**
 * Proxies an authenticated admin request to the backend, refreshing the
 * access token when it is missing or expired. Cookies are rotated transparently.
 */
export async function proxyAdminRequest(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const method = request.method.toUpperCase();
  const contentType = request.headers.get("content-type");

  try {
    let token = accessToken;
    let refreshedTokens: AuthSession | null = null;

    if (!token) {
      refreshedTokens = await refreshAdminSession(refreshToken);
      if (!refreshedTokens) {
        return clearAuthCookies(
          NextResponse.json({ message: "Not authenticated" }, { status: 401 }),
        );
      }
      token = refreshedTokens.accessToken;
    }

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

    const forward = (accessTokenValue: string) =>
      fetch(`${BACKEND_API_URL}${backendPath}`, {
        method,
        headers: {
          Authorization: `Bearer ${accessTokenValue}`,
          ...(contentType ? { "Content-Type": contentType } : {}),
        },
        body: body && body.byteLength > 0 ? body : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });

    let response = await forward(token);

    if (response.status === 401 && !refreshedTokens) {
      refreshedTokens = await refreshAdminSession(refreshToken);
      if (refreshedTokens) {
        response = await forward(refreshedTokens.accessToken);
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
