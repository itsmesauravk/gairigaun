import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BookingsModule } from '../bookings/bookings.module';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [AuthModule, BookingsModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
