import { Inject, Injectable, Logger } from '@nestjs/common';
import { resolveMailAddress, resolveMailAddresses } from './address';
import { MailDeliveryError } from './mail.errors';
import { MAIL_CONFIG, MAIL_PROVIDER } from './mail.tokens';
import type { MailConfig } from './mail.config';
import type {
  MailProvider,
  MailSendResult,
  MailTemplate,
  OutboundMailInput,
  ResolvedMailMessage,
  SendTemplateOptions,
} from './mail.types';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_CONFIG) private readonly config: MailConfig,
    @Inject(MAIL_PROVIDER) private readonly provider: MailProvider,
  ) {}

  async sendTemplate<TPayload>(
    template: MailTemplate<TPayload>,
    payload: TPayload,
    options: SendTemplateOptions,
  ): Promise<MailSendResult> {
    const rendered = template.render(payload, {
      appName: this.config.appName,
      siteUrl: this.config.siteUrl,
    });

    return this.send(
      {
        to: options.to,
        from: options.from,
        replyTo: options.replyTo ?? this.config.replyTo,
        cc: options.cc,
        bcc: options.bcc,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        tags: options.tags ? [template.id, ...options.tags] : [template.id],
        headers: options.headers,
      },
      template.id,
    );
  }

  async send(
    input: OutboundMailInput,
    templateId?: string,
  ): Promise<MailSendResult> {
    const message = this.resolveMessage(input);
    const label = templateId ? `"${templateId}"` : 'email';

    try {
      const result = await this.provider.send(message);
      this.logger.log(
        `Sent ${label} to ${message.to.length} recipient(s) via ${this.provider.name} (${result.id})`,
      );
      return result;
    } catch (error) {
      const reason =
        error instanceof Error && error.message
          ? error.message
          : 'Unknown mail provider error';
      this.logger.error(
        `Failed to send ${label} via ${this.provider.name}: ${reason}`,
      );
      if (error instanceof MailDeliveryError) throw error;
      throw new MailDeliveryError(reason, {
        provider: this.provider.name,
        cause: error,
      });
    }
  }

  private resolveMessage(input: OutboundMailInput): ResolvedMailMessage {
    const to = resolveMailAddresses(input.to).filter(
      (address) => address.address.length > 0,
    );
    if (to.length === 0) {
      throw new MailDeliveryError('Email requires at least one recipient');
    }
    if (!input.subject.trim()) {
      throw new MailDeliveryError('Email subject is required');
    }
    if (!input.html.trim() || !input.text.trim()) {
      throw new MailDeliveryError('Email HTML and text bodies are required');
    }

    return {
      from: input.from ? resolveMailAddress(input.from) : this.config.from,
      to,
      cc: input.cc ? resolveMailAddresses(input.cc) : undefined,
      bcc: input.bcc ? resolveMailAddresses(input.bcc) : undefined,
      replyTo: input.replyTo ? resolveMailAddresses(input.replyTo) : undefined,
      subject: input.subject.trim(),
      html: input.html,
      text: input.text,
      tags: input.tags,
      headers: input.headers,
    };
  }
}
