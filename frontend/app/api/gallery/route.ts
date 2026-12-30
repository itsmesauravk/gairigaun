import { proxyPublicJson } from "@/lib/api/backend";

export async function GET() {
  return proxyPublicJson("/api/gallery");
}
