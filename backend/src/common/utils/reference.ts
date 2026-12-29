import { randomBytes } from 'node:crypto';

/**
 * Generates short human-friendly references such as GR-1A2B3C or PAY-9F8E7D.
 */
export function createReference(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  const random = randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${stamp}${random}`;
}
