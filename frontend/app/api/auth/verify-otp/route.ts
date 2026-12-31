import { NextRequest, NextResponse } from "next/server";
import { logoutWithBackend, verifyOtpWithBackend } from "@/lib/auth/backend";
import { isAdminUser } from "@/lib/auth/constants";
import { applyAuthCookies } from "@/lib/auth/cookies";

export async function POST(request: NextRequest) {
  let payload: { challengeToken?: unknown; code?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json(
      { message: "Invalid request body" },
      { status: 400 },
    );
  }

  const challengeToken =
    typeof payload.challengeToken === "string"
      ? payload.challengeToken.trim()
      : "";
  const code = typeof payload.code === "string" ? payload.code.trim() : "";

  if (!challengeToken || !code) {
    return NextResponse.json(
      { message: "Verification code is required" },
      { status: 400 },
    );
  }

  const result = await verifyOtpWithBackend(challengeToken, code);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }

  const { accessToken, refreshToken, tokenType, expiresIn, user } =
    result.data;

  if (!isAdminUser(user)) {
    await logoutWithBackend(refreshToken);
    return NextResponse.json(
      { message: "This account does not have admin access." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({ user });
  return applyAuthCookies(response, {
    accessToken,
    refreshToken,
    tokenType,
    expiresIn,
  });
}
