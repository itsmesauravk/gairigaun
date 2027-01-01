import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MailModule } from '../mail/mail.module';
import {
  AdminEventEnquiriesController,
  EventEnquiriesController,
} from './event-enquiries.controller';
import { EventEnquiriesService } from './event-enquiries.service';

@Module({
  imports: [AuthModule, MailModule],
  controllers: [EventEnquiriesController, AdminEventEnquiriesController],
  providers: [EventEnquiriesService],
  exports: [EventEnquiriesService],
})
export class EnquiriesModule {}
