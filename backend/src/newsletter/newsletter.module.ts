import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  AdminNewsletterController,
  NewsletterController,
} from './newsletter.controller';
import { NewsletterService } from './newsletter.service';

@Module({
  imports: [AuthModule],
  controllers: [NewsletterController, AdminNewsletterController],
  providers: [NewsletterService],
  exports: [NewsletterService],
})
export class NewsletterModule {}
