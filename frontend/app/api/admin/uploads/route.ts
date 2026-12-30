import { NextRequest, NextResponse } from "next/server";
import { refreshAdminSession } from "@/lib/auth/admin-proxy";
import type { AuthSession } from "@/lib/auth/backend";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/constants";
import { applyAuthCookies, clearAuthCookies } from "@/lib/auth/cookies";

const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

// Matches the backend multer hard limit; the backend enforces the configured
// per-image limit (STORAGE_MAX_UPLOAD_MB, default 5 MB) as well.
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

type UploadPayload = {
  key?: unknown;
  url?: unknown;
  message?: unknown;
};

function errorMessage(payload: UploadPayload | null, fallback: string): string {
  const message = payload?.message;
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string" && message.trim()) return message;
  return fallback;
}

async function forwardUpload(
  accessToken: string,
  body: ArrayBuffer,
  contentType: string,
): Promise<Response> {
  return fetch(`${BACKEND_API_URL}/api/storage/images`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": contentType,
    },
    body,
    signal: AbortSignal.timeout(30000),
  });
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return NextResponse.json(
      { message: "Expected a multipart form upload." },
      { status: 400 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { message: "Image is too large." },
      { status: 413 },
    );
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshedTokens: AuthSession | null = null;
  let token = accessToken;

  if (!token) {
    refreshedTokens = await refreshAdminSession(refreshToken);
    if (!refreshedTokens) {
      return clearAuthCookies(
        NextResponse.json({ message: "Not authenticated" }, { status: 401 }),
      );
    }
    token = refreshedTokens.accessToken;
  }

  let body: ArrayBuffer;
  try {
    body = await request.arrayBuffer();
  } catch {
    return NextResponse.json(
      { message: "Could not read the upload." },
      { status: 400 },
    );
  }

  if (body.byteLength === 0) {
    return NextResponse.json(
      { message: "The uploaded file is empty." },
      { status: 400 },
    );
  }
  if (body.byteLength > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { message: "Image is too large." },
      { status: 413 },
    );
  }

  try {
    let response = await forwardUpload(token, body, contentType);

    if (response.status === 401 && !refreshedTokens) {
      refreshedTokens = await refreshAdminSession(refreshToken);
      if (refreshedTokens) {
        response = await forwardUpload(
          refreshedTokens.accessToken,
          body,
          contentType,
        );
      }
    }

    let payload: UploadPayload | null = null;
    try {
      payload = (await response.json()) as UploadPayload;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      if (response.status === 401) {
        return clearAuthCookies(
          NextResponse.json(
            { message: "Your session has expired. Please sign in again." },
            { status: 401 },
          ),
        );
      }
      const nextResponse = NextResponse.json(
        { message: errorMessage(payload, "Image upload failed.") },
        { status: response.status },
      );
      return refreshedTokens
        ? applyAuthCookies(nextResponse, refreshedTokens)
        : nextResponse;
    }

    if (typeof payload?.key !== "string" || typeof payload?.url !== "string") {
      return NextResponse.json(
        { message: "Unexpected response from the storage service." },
        { status: 502 },
      );
    }

    const nextResponse = NextResponse.json({
      key: payload.key,
      url: payload.url,
    });
    return refreshedTokens
      ? applyAuthCookies(nextResponse, refreshedTokens)
      : nextResponse;
  } catch (error) {
    console.error("Image upload proxy failed:", error);
    return NextResponse.json(
      { message: "Image storage service is unavailable. Please try again." },
      { status: 503 },
    );
  }
}
