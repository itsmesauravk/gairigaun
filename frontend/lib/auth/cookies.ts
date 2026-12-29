import type { NextResponse } from "next/server";
import type { AuthTokens } from "./backend";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "./constants";

const isProduction = process.env.NODE_ENV === "production";
const FALLBACK_REFRESH_SECONDS = 60 * 60 * 24 * 7;

function secondsUntilExpiry(token: string, fallbackSeconds: number): number {
  const payload = token.split(".")[1];
  if (!payload) return fallbackSeconds;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { exp?: unknown };
    if (typeof decoded.exp === "number") {
      return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000));
    }
  } catch {
    // Fall back to the configured lifetime if the token cannot be decoded.
  }
  return fallbackSeconds;
}

export function applyAuthCookies(
  response: NextResponse,
  tokens: AuthTokens,
): NextResponse {
  response.cookies.set({
    name: ACCESS_COOKIE,
    value: tokens.accessToken,
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: secondsUntilExpiry(tokens.accessToken, tokens.expiresIn || 3600),
  });
  response.cookies.set({
    name: REFRESH_COOKIE,
    value: tokens.refreshToken,
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: secondsUntilExpiry(tokens.refreshToken, FALLBACK_REFRESH_SECONDS),
  });
  return response;
}

export function clearAuthCookies(response: NextResponse): NextResponse {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set({
      name,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
