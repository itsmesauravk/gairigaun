import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MailModule } from '../mail/mail.module';
import {
  AdminBookingsController,
  BookingsPublicController,
} from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  imports: [AuthModule, MailModule],
  controllers: [BookingsPublicController, AdminBookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
