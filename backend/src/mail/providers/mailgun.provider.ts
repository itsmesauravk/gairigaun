import FormData from 'form-data';
import Mailgun from 'mailgun.js';
import type {
  Interfaces,
  MailgunMessageData,
  MessagesSendResult,
} from 'mailgun.js/definitions';
import { formatMailAddress } from '../address';
import { MailDeliveryError } from '../mail.errors';
import type {
  MailProvider,
  MailSendResult,
  ResolvedMailMessage,
} from '../mail.types';
import type { MailgunProviderConfig } from '../mail.config';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error.trim()) return error.trim();
  return 'Unknown Mailgun error';
}

export class MailgunMailProvider implements MailProvider {
  readonly name = 'mailgun';
  private readonly client: Interfaces.IMailgunClient;

  constructor(private readonly config: MailgunProviderConfig) {
    const mailgun = new Mailgun(FormData);
    this.client = mailgun.client({
      username: 'api',
      key: config.apiKey,
      url: config.apiUrl,
      timeout: config.timeoutMs,
    });
  }

  async send(message: ResolvedMailMessage): Promise<MailSendResult> {
    const payload = this.toPayload(message);

    let response: MessagesSendResult;
    try {
      response = await this.client.messages.create(this.config.domain, payload);
    } catch (error) {
      throw new MailDeliveryError(
        `Mailgun rejected the message: ${errorMessage(error)}`,
        { provider: this.name, cause: error },
      );
    }

    if (response.status < 200 || response.status >= 300) {
      throw new MailDeliveryError(
        `Mailgun returned status ${response.status}: ${response.message ?? response.details ?? 'unknown error'}`,
        { provider: this.name },
      );
    }

    return {
      id: response.id ?? response.message ?? 'accepted',
      provider: this.name,
    };
  }

  private toPayload(message: ResolvedMailMessage): MailgunMessageData {
    const payload: MailgunMessageData = {
      from: formatMailAddress(message.from),
      to: message.to.map(formatMailAddress),
      subject: message.subject,
      html: message.html,
      text: message.text,
    };

    if (message.cc?.length) {
      payload.cc = message.cc.map(formatMailAddress);
    }
    if (message.bcc?.length) {
      payload.bcc = message.bcc.map(formatMailAddress);
    }
    if (message.replyTo?.length) {
      payload['h:Reply-To'] = message.replyTo.map(formatMailAddress).join(', ');
    }
    if (message.tags?.length) {
      payload['o:tag'] = message.tags;
    }
    for (const [key, value] of Object.entries(message.headers ?? {})) {
      payload[`h:${key}`] = value;
    }

    return payload;
  }
}
