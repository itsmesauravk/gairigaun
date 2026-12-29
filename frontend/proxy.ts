import { NextResponse, type NextRequest } from "next/server";
import { fetchCurrentUser } from "@/lib/auth/backend";
import {
  ACCESS_COOKIE,
  ADMIN_USER_HEADER,
  REFRESH_COOKIE,
  isAdminUser,
} from "@/lib/auth/constants";

function redirectToLogin(request: NextRequest, nextPath: string) {
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = `?next=${encodeURIComponent(nextPath)}`;
  return NextResponse.redirect(url);
}

function redirectToLogout(
  request: NextRequest,
  reason: "expired" | "forbidden",
) {
  const url = request.nextUrl.clone();
  url.pathname = "/api/auth/logout";
  url.search = `?reason=${reason}`;
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const isLoginPage = pathname === "/admin/login";

  if (isLoginPage) {
    if (accessToken || refreshToken) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const nextPath = `${pathname}${search}`;

  if (!accessToken && !refreshToken) {
    return redirectToLogin(request, nextPath);
  }

  if (accessToken) {
    const user = await fetchCurrentUser(accessToken);
    if (user) {
      if (!isAdminUser(user)) {
        return redirectToLogout(request, "forbidden");
      }

      // Pass the verified user to server components so they don't need to
      // fetch or redirect during rendering.
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set(
        ADMIN_USER_HEADER,
        encodeURIComponent(JSON.stringify(user)),
      );
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
  }

  if (refreshToken) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/auth/refresh";
    url.search = `?next=${encodeURIComponent(nextPath)}`;
    return NextResponse.redirect(url);
  }

  return redirectToLogout(request, "expired");
}

export const config = {
  matcher: ["/admin/:path*"],
};
