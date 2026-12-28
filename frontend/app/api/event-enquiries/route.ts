import { NextResponse } from "next/server";
import { eventEnquirySchema } from "@/lib/validation";
import { appendRecord, createReference } from "@/lib/store";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = eventEnquirySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review your details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { eventType, date, guests, organisation, name, phone, email, notes } =
    parsed.data;
  const reference = createReference("EV");

  try {
    await appendRecord("event-enquiries", {
      reference,
      eventType,
      date,
      guests,
      organisation: organisation || null,
      name,
      phone,
      email,
      notes: notes || null,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to store event enquiry", error);
    return NextResponse.json(
      { error: "We could not save your enquiry. Please try again shortly." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
