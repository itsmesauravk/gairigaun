import { revalidatePath, revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { proxyAdminRequest } from "@/lib/auth/admin-proxy";
import { WEBSITE_CONFIG_TAG } from "@/lib/site-config/get-website-config";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

/**
 * Maps admin team-management paths onto the backend's RBAC/admin endpoints.
 * Everything else under /api/admin/* maps 1:1 to /api/admin/* on the backend.
 */
function resolveBackendPath(path: string[]): string {
  if (path[0] === "profile" && path.length === 1) {
    return "/api/auth/me";
  }

  if (path[0] !== "team") {
    return `/api/admin/${path.map(encodeURIComponent).join("/")}`;
  }

  const [, resource, ...rest] = path;
  if (resource === "admins" || resource === "roles" || resource === "permissions") {
    const suffix = rest.length
      ? `/${rest.map(encodeURIComponent).join("/")}`
      : "";
    return `/api/${resource}${suffix}`;
  }

  return `/api/admin/${path.map(encodeURIComponent).join("/")}`;
}

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const suffix = request.nextUrl.search;
  const response = await proxyAdminRequest(
    request,
    `${resolveBackendPath(path)}${suffix}`,
  );

  const updatesSiteProfile =
    response.ok &&
    path[0] === "settings" &&
    (request.method === "PUT" || request.method === "PATCH");
  if (updatesSiteProfile) {
    revalidateTag(WEBSITE_CONFIG_TAG, { expire: 0 });
    revalidatePath("/", "layout");
  }

  return response;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
