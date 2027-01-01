export class MailDeliveryError extends Error {
  readonly provider?: string;

  constructor(
    message: string,
    options?: { provider?: string; cause?: unknown },
  ) {
    super(
      message,
      options?.cause !== undefined ? { cause: options.cause } : {},
    );
    this.name = 'MailDeliveryError';
    this.provider = options?.provider;
  }
}
