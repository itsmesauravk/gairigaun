import { differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { villas as defaultVillas, type Villa } from "@/lib/content";

export const DEPOSIT_RATE = 0.3;

export function stayNights(arrival?: string, departure?: string): number {
  if (!arrival || !departure) return 0;
  const start = parseISO(arrival);
  const end = parseISO(departure);
  if (!isValid(start) || !isValid(end) || end <= start) return 0;
  return differenceInCalendarDays(end, start);
}

export function depositAmount(total: number): number {
  return Math.round(total * DEPOSIT_RATE);
}

export function findVilla(
  id: string | undefined,
  villas: Villa[] = defaultVillas,
): Villa | undefined {
  return villas.find((villa) => villa.id === id);
}

export function villaEstimate(
  villa: Villa,
  arrival?: string,
  departure?: string,
): { nights: number; total: number; deposit: number } {
  const nights = stayNights(arrival, departure);
  const total = nights * villa.rate;
  return { nights, total, deposit: depositAmount(total) };
}
