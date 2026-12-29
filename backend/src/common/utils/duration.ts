const UNIT_SECONDS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
};

export function durationToSeconds(
  value: string | undefined,
  fallback: string,
): number {
  const input = (value?.trim() || fallback).trim();
  const match = /^(\d+)([smhd])?$/.exec(input);
  if (!match) {
    throw new Error(
      `Invalid duration "${input}" (expected values like 15m, 1h, 7d)`,
    );
  }
  const unit = match[2] ?? 's';
  return Number(match[1]) * UNIT_SECONDS[unit];
}
