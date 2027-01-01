import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { loadMailConfig, type MailConfig } from './mail.config';
import { MailService } from './mail.service';
import { MAIL_CONFIG, MAIL_PROVIDER } from './mail.tokens';
import type { MailProvider } from './mail.types';
import { MailgunMailProvider } from './providers/mailgun.provider';

function createMailProvider(config: MailConfig): MailProvider {
  switch (config.provider) {
    case 'mailgun':
      return new MailgunMailProvider(config.mailgun);
  }
}

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: MAIL_CONFIG,
      inject: [ConfigService],
      useFactory: loadMailConfig,
    },
    {
      provide: MAIL_PROVIDER,
      inject: [MAIL_CONFIG],
      useFactory: createMailProvider,
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
