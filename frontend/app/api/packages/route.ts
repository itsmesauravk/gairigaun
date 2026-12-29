import type { NextRequest } from "next/server";
import { proxyPublicJson } from "@/lib/api/backend";
import { proxyAdminRequest } from "@/lib/auth/admin-proxy";

export async function GET() {
  return proxyPublicJson("/api/packages");
}

export async function PUT(request: NextRequest) {
  return proxyAdminRequest(request, "/api/admin/packages");
}
