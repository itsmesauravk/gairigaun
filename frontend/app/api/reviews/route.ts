import { NextResponse } from "next/server";
import { reviewSchema } from "@/lib/validation";
import { appendRecord, readRecords } from "@/lib/store";
import type { Review } from "@/lib/content";

type StoredReview = Review & { createdAt: string };

export async function GET() {
  try {
    const stored = await readRecords<StoredReview>("reviews");
    return NextResponse.json({ reviews: stored.reverse() });
  } catch (error) {
    console.error("Failed to read reviews", error);
    return NextResponse.json(
      { error: "Could not load reviews right now." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review your review.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, location, stay, rating, quote } = parsed.data;
  const createdAt = new Date().toISOString();
  const review: StoredReview = {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    location: location || undefined,
    stay: stay || undefined,
    rating,
    quote,
    createdAt,
  };

  try {
    await appendRecord("reviews", { ...review });
  } catch (error) {
    console.error("Failed to store review", error);
    return NextResponse.json(
      { error: "We could not save your review. Please try again shortly." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, review }, { status: 201 });
}
