import { NextRequest, NextResponse } from "next/server";
import { logoutWithBackend } from "@/lib/auth/backend";
import { REFRESH_COOKIE, safeAdminRedirect } from "@/lib/auth/constants";
import { clearAuthCookies } from "@/lib/auth/cookies";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await logoutWithBackend(refreshToken);
  }

  const response = NextResponse.json({ success: true });
  return clearAuthCookies(response);
}

export async function GET(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await logoutWithBackend(refreshToken);
  }

  const reason = request.nextUrl.searchParams.get("reason");
  const next = safeAdminRedirect(request.nextUrl.searchParams.get("next"));
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  if (reason === "forbidden" || reason === "expired") {
    url.searchParams.set("error", reason);
  }
  if (next !== "/admin") {
    url.searchParams.set("next", next);
  }

  const response = NextResponse.redirect(url);
  return clearAuthCookies(response);
}
