import { NextResponse } from "next/server";
import { paymentSchema } from "@/lib/validation";
import { appendRecord, createReference } from "@/lib/store";
import { findVilla, villaEstimate } from "@/lib/booking";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = paymentSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review your payment details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { villaId, arrival, departure, guests, name, email, phone, method, paymentDetail, notes } =
    parsed.data;
  const villa = findVilla(villaId);
  if (!villa) {
    return NextResponse.json(
      { error: "Please choose one of our villas." },
      { status: 400 },
    );
  }

  if (guests > villa.sleeps) {
    return NextResponse.json(
      {
        error: `${villa.name} comfortably hosts up to ${villa.sleeps} guests.`,
      },
      { status: 400 },
    );
  }

  const estimate = villaEstimate(villa, arrival, departure);
  if (estimate.nights < 1) {
    return NextResponse.json(
      { error: "Departure must be after arrival." },
      { status: 400 },
    );
  }

  const reference = createReference("PAY");
  const paidAt = new Date().toISOString();
  const receipt = {
    reference,
    villa: villa.name,
    villaId: villa.id,
    arrival,
    departure,
    guests,
    nights: estimate.nights,
    total: estimate.total,
    deposit: estimate.deposit,
    method,
    paymentDetail,
    paidAt,
  };

  try {
    await appendRecord("payments", {
      ...receipt,
      name,
      email,
      phone,
      notes: notes || null,
      status: "advance-paid",
    });
    await appendRecord("reservations", {
      reference,
      name,
      email,
      phone,
      arrival,
      departure,
      guests,
      villa: villa.name,
      interest: "stay",
      type: "stay",
      status: "deposit-paid",
      amountPaid: estimate.deposit,
      total: estimate.total,
      notes: notes || null,
      createdAt: paidAt,
    });
  } catch (error) {
    console.error("Failed to store advance payment", error);
    return NextResponse.json(
      { error: "We could not confirm the payment. Please try again shortly." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, reference, receipt }, { status: 201 });
}
