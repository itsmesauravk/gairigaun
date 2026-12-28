import { NextResponse } from "next/server";
import { availabilitySchema } from "@/lib/validation";
import { findVilla, stayNights, villaEstimate } from "@/lib/booking";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = availabilitySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review your dates.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { villaId, arrival, departure, guests } = parsed.data;
  const villa = findVilla(villaId);
  if (!villa) {
    return NextResponse.json(
      { error: "Please choose one of our villas." },
      { status: 400 },
    );
  }

  const nights = stayNights(arrival, departure);
  if (nights < 1) {
    return NextResponse.json(
      { error: "Departure must be after arrival." },
      { status: 400 },
    );
  }

  if (guests > villa.sleeps) {
    return NextResponse.json({
      available: false,
      reason: `${villa.name} comfortably hosts up to ${villa.sleeps} guests. Choose the Family Villa for larger groups.`,
    });
  }

  const estimate = villaEstimate(villa, arrival, departure);
  return NextResponse.json({
    available: true,
    villa: { id: villa.id, name: villa.name, rate: villa.rate },
    nights: estimate.nights,
    total: estimate.total,
    deposit: estimate.deposit,
  });
}
