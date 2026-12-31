import { NextRequest, NextResponse } from "next/server";
import {
  isLoginChallenge,
  loginWithBackend,
  logoutWithBackend,
} from "@/lib/auth/backend";
import { isAdminUser } from "@/lib/auth/constants";
import { applyAuthCookies } from "@/lib/auth/cookies";

export async function POST(request: NextRequest) {
  let payload: { email?: unknown; password?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json(
      { message: "Invalid request body" },
      { status: 400 },
    );
  }

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const password = typeof payload.password === "string" ? payload.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { message: "Email and password are required" },
      { status: 400 },
    );
  }

  const result = await loginWithBackend(email, password);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }

  if (isLoginChallenge(result.data)) {
    return NextResponse.json(result.data);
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
