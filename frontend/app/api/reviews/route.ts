import { proxyPublicJson } from "@/lib/api/backend";

export async function GET() {
  return proxyPublicJson("/api/reviews");
}

export async function POST(request: Request) {
  return proxyPublicJson("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
}
