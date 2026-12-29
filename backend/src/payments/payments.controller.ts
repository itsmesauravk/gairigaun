import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreatePaymentDto, ListPaymentsQueryDto } from './dto/payment.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Record a villa advance payment and hold the booking',
  })
  create(@Body() dto: CreatePaymentDto) {
    return this.payments.create(dto);
  }
}

@ApiTags('Admin — Payments')
@ApiBearerAuth()
@Controller('admin/payments')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminPaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get()
  @Permissions('bookings.view')
  @ApiOperation({ summary: 'List recorded payments' })
  list(@Query() query: ListPaymentsQueryDto) {
    return this.payments.list(query);
  }
}
