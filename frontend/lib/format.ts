import { format, isValid, parseISO } from "date-fns";

const nprFormatter = new Intl.NumberFormat("en-US");

export function formatNpr(value: number): string {
  return `NPR ${nprFormatter.format(Math.round(value))}`;
}

export function formatIsoDate(iso: string, pattern = "d MMM yyyy"): string {
  const date = parseISO(iso);
  return isValid(date) ? format(date, pattern) : iso;
}
