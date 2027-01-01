import type { MailAddress, MailAddressInput } from './mail.types';

const SIMPLE_EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function parseMailAddress(
  input: string,
  fallbackName?: string,
): MailAddress {
  const value = input.trim();
  if (!value) {
    throw new Error('Mail address cannot be empty');
  }

  const bracketMatch = value.match(/^(.*)<([^<>]+)>$/);
  const rawAddress = bracketMatch ? bracketMatch[2].trim() : value;
  if (!SIMPLE_EMAIL_PATTERN.test(rawAddress)) {
    throw new Error(`Invalid mail address: ${value}`);
  }

  const rawName = bracketMatch
    ? bracketMatch[1]
        .trim()
        .replace(/^"(.*)"$/, '$1')
        .trim()
    : undefined;
  const name = rawName || fallbackName?.trim() || undefined;
  return { address: rawAddress, name };
}

export function resolveMailAddress(
  input: MailAddressInput,
  fallbackName?: string,
): MailAddress {
  if (typeof input === 'string') {
    return parseMailAddress(input, fallbackName);
  }

  const address = input.address.trim();
  if (!SIMPLE_EMAIL_PATTERN.test(address)) {
    throw new Error(`Invalid mail address: ${input.address}`);
  }
  return {
    address,
    name: input.name?.trim() || fallbackName?.trim() || undefined,
  };
}

export function resolveMailAddresses(
  input: MailAddressInput | MailAddressInput[],
  fallbackName?: string,
): MailAddress[] {
  const list = Array.isArray(input) ? input : [input];
  return list
    .map((entry) => resolveMailAddress(entry, fallbackName))
    .filter((entry) => entry.address.length > 0);
}

export function formatMailAddress(address: MailAddress): string {
  if (!address.name) return address.address;
  const escapedName = address.name.replace(/["\\]/g, '\\$&');
  return `"${escapedName}" <${address.address}>`;
}
