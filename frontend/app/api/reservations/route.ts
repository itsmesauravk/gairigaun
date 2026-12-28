import { NextResponse } from "next/server";
import { reservationSchema } from "@/lib/validation";
import { appendRecord, createReference } from "@/lib/store";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = reservationSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review your details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const {
    name,
    email,
    phone,
    arrival,
    departure,
    guests,
    notes,
    interest,
    villa,
    package: packageName,
    type,
  } = parsed.data;
  const reference = createReference("GR");

  try {
    await appendRecord("reservations", {
      reference,
      name,
      email,
      phone: phone || null,
      arrival,
      departure,
      guests,
      notes: notes || null,
      interest: interest || null,
      villa: villa || null,
      package: packageName || null,
      type: type || "stay",
      status: "enquiry",
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to store reservation enquiry", error);
    return NextResponse.json(
      { error: "We could not save your enquiry. Please try again shortly." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
