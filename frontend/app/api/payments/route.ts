import { proxyPublicJson } from "@/lib/api/backend";

export async function POST(request: Request) {
  return proxyPublicJson("/api/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
}
