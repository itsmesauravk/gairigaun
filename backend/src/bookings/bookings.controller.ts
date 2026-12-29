import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { BookingsService } from './bookings.service';
import {
  AvailabilityDto,
  CreateAdminBookingDto,
  CreateReservationDto,
  ListBookingsQueryDto,
  UpdateBookingDto,
  UpdateBookingStatusDto,
} from './dto/booking.dto';

@ApiTags('Bookings')
@Controller()
export class BookingsPublicController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('availability')
  @HttpCode(200)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Check villa availability and price' })
  availability(@Body() dto: AvailabilityDto) {
    return this.bookings.checkAvailability(dto);
  }

  @Post('reservations')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit a booking or general enquiry' })
  reserve(@Body() dto: CreateReservationDto) {
    return this.bookings.createReservation(dto);
  }
}

@ApiTags('Admin — Bookings')
@ApiBearerAuth()
@Controller('admin/bookings')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminBookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  @Permissions('bookings.view')
  @ApiOperation({ summary: 'List bookings with filters' })
  list(@Query() query: ListBookingsQueryDto) {
    return this.bookings.list(query);
  }

  @Get(':id')
  @Permissions('bookings.view')
  @ApiOperation({ summary: 'Get a booking' })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.get(id);
  }

  @Post()
  @Permissions('bookings.create')
  @ApiOperation({ summary: 'Create a booking' })
  create(@Body() dto: CreateAdminBookingDto) {
    return this.bookings.createAdmin(dto);
  }

  @Patch(':id')
  @Permissions('bookings.update')
  @ApiOperation({ summary: 'Update a booking' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingDto,
  ) {
    return this.bookings.update(id, dto);
  }

  @Patch(':id/status')
  @Permissions('bookings.update')
  @ApiOperation({ summary: 'Change a booking status' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.bookings.updateStatus(id, dto.status);
  }

  @Patch(':id/cancel')
  @Permissions('bookings.cancel')
  @ApiOperation({ summary: 'Cancel a booking' })
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.updateStatus(id, 'cancelled');
  }
}
