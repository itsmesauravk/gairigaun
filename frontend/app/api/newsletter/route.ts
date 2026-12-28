import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation";
import { appendRecord } from "@/lib/store";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Please enter a valid email address.",
      },
      { status: 400 },
    );
  }

  try {
    await appendRecord("newsletter", {
      email: parsed.data.email,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to store newsletter signup", error);
    return NextResponse.json(
      {
        error:
          "We could not save your subscription. Please try again shortly.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
