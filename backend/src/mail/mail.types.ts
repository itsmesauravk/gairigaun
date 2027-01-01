export interface MailAddress {
  address: string;
  name?: string;
}

export type MailAddressInput = string | MailAddress;

export interface ResolvedMailMessage {
  from: MailAddress;
  to: MailAddress[];
  cc?: MailAddress[];
  bcc?: MailAddress[];
  replyTo?: MailAddress[];
  subject: string;
  html: string;
  text: string;
  tags?: string[];
  headers?: Record<string, string>;
}

export interface MailSendResult {
  id: string;
  provider: string;
}

export interface MailProvider {
  readonly name: string;
  send(message: ResolvedMailMessage): Promise<MailSendResult>;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface MailTemplateContext {
  appName: string;
  siteUrl: string;
}

export interface MailTemplate<TPayload> {
  readonly id: string;
  render(payload: TPayload, context: MailTemplateContext): RenderedEmail;
}

export interface OutboundMailInput {
  to: MailAddressInput | MailAddressInput[];
  subject: string;
  html: string;
  text: string;
  from?: MailAddressInput;
  replyTo?: MailAddressInput | MailAddressInput[];
  cc?: MailAddressInput | MailAddressInput[];
  bcc?: MailAddressInput | MailAddressInput[];
  tags?: string[];
  headers?: Record<string, string>;
}

export interface SendTemplateOptions {
  to: MailAddressInput | MailAddressInput[];
  from?: MailAddressInput;
  replyTo?: MailAddressInput | MailAddressInput[];
  cc?: MailAddressInput | MailAddressInput[];
  bcc?: MailAddressInput | MailAddressInput[];
  tags?: string[];
  headers?: Record<string, string>;
}
