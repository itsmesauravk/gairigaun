import type { ConfigService } from '@nestjs/config';
import { parseMailAddress } from './address';
import type { MailAddress } from './mail.types';

export type MailProviderName = 'mailgun';

export interface MailgunProviderConfig {
  apiKey: string;
  domain: string;
  apiUrl: string;
  timeoutMs: number;
}

export interface MailConfig {
  provider: MailProviderName;
  appName: string;
  siteUrl: string;
  from: MailAddress;
  replyTo?: MailAddress;
  mailgun: MailgunProviderConfig;
}

function required(
  config: ConfigService,
  key: string,
  message = `${key} is required`,
): string {
  const value = config.get<string>(key)?.trim();
  if (!value) throw new Error(message);
  return value;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function mailgunApiUrl(config: ConfigService): string {
  const explicit = config.get<string>('MAILGUN_API_URL')?.trim();
  if (explicit) return trimTrailingSlash(explicit);

  const region = (config.get<string>('MAILGUN_REGION') ?? 'us')
    .trim()
    .toLowerCase();
  if (region === 'eu') return 'https://api.eu.mailgun.net';
  if (region === 'us' || region === '') return 'https://api.mailgun.net';
  throw new Error('MAILGUN_REGION must be either "us" or "eu"');
}

function parseTimeout(value: string | undefined): number {
  if (!value?.trim()) return 10_000;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1_000 || parsed > 60_000) {
    throw new Error('MAILGUN_TIMEOUT_MS must be between 1000 and 60000');
  }
  return Math.round(parsed);
}

export function loadMailConfig(config: ConfigService): MailConfig {
  const providerName = (config.get<string>('MAIL_PROVIDER') ?? 'mailgun')
    .trim()
    .toLowerCase();
  if (providerName !== 'mailgun') {
    throw new Error(
      `Unsupported MAIL_PROVIDER "${providerName}". Supported providers: mailgun`,
    );
  }

  const appName = config.get<string>('MAIL_APP_NAME')?.trim() || 'Gairigaun';
  const siteUrl = trimTrailingSlash(
    config.get<string>('FRONTEND_URL')?.trim() || 'http://localhost:3001',
  );
  const apiKey = required(config, 'MAILGUN_API_KEY');
  const domain = required(config, 'MAILGUN_DOMAIN');
  const fromName = config.get<string>('MAIL_FROM_NAME')?.trim() || appName;
  const fromValue =
    config.get<string>('MAIL_FROM_EMAIL')?.trim() || `no-reply@${domain}`;
  const from = parseMailAddress(fromValue, fromName);

  const replyToValue = config.get<string>('MAIL_REPLY_TO')?.trim();

  return {
    provider: providerName,
    appName,
    siteUrl,
    from,
    replyTo: replyToValue ? parseMailAddress(replyToValue) : undefined,
    mailgun: {
      apiKey,
      domain,
      apiUrl: mailgunApiUrl(config),
      timeoutMs: parseTimeout(config.get<string>('MAILGUN_TIMEOUT_MS')),
    },
  };
}
