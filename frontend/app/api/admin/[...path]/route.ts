import type { NextRequest } from "next/server";
import { proxyAdminRequest } from "@/lib/auth/admin-proxy";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const suffix = request.nextUrl.search;
  return proxyAdminRequest(
    request,
    `/api/admin/${path.map(encodeURIComponent).join("/")}${suffix}`,
  );
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
