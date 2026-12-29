import { NextRequest, NextResponse } from "next/server";
import { logoutWithBackend, refreshWithBackend } from "@/lib/auth/backend";
import {
  REFRESH_COOKIE,
  isAdminUser,
  safeAdminRedirect,
} from "@/lib/auth/constants";
import { applyAuthCookies, clearAuthCookies } from "@/lib/auth/cookies";

function loginRedirect(
  request: NextRequest,
  error: "expired" | "forbidden",
  next: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  url.searchParams.set("error", error);
  if (next !== "/admin") {
    url.searchParams.set("next", next);
  }
  return clearAuthCookies(NextResponse.redirect(url));
}

export async function GET(request: NextRequest) {
  const next = safeAdminRedirect(request.nextUrl.searchParams.get("next"));
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return loginRedirect(request, "expired", next);
  }

  const result = await refreshWithBackend(refreshToken);
  if (!result.ok) {
    return loginRedirect(request, "expired", next);
  }

  const { accessToken, refreshToken: nextRefreshToken, tokenType, expiresIn, user } = result.data;

  if (!isAdminUser(user)) {
    await logoutWithBackend(nextRefreshToken);
    return loginRedirect(request, "forbidden", next);
  }

  const response = NextResponse.redirect(new URL(next, request.url));
  return applyAuthCookies(response, {
    accessToken,
    refreshToken: nextRefreshToken,
    tokenType,
    expiresIn,
  });
}

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return clearAuthCookies(
      NextResponse.json({ message: "Not authenticated" }, { status: 401 }),
    );
  }

  const result = await refreshWithBackend(refreshToken);
  if (!result.ok) {
    return clearAuthCookies(
      NextResponse.json(
        { message: "Your session has expired. Please sign in again." },
        { status: 401 },
      ),
    );
  }

  const { accessToken, refreshToken: nextRefreshToken, tokenType, expiresIn, user } = result.data;

  if (!isAdminUser(user)) {
    await logoutWithBackend(nextRefreshToken);
    return clearAuthCookies(
      NextResponse.json(
        { message: "Admin access required" },
        { status: 403 },
      ),
    );
  }

  const response = NextResponse.json({ user });
  return applyAuthCookies(response, {
    accessToken,
    refreshToken: nextRefreshToken,
    tokenType,
    expiresIn,
  });
}
