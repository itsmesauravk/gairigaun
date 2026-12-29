import {
  Body,
  Controller,
  Get,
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
import {
  CreateEventEnquiryDto,
  ListEventEnquiriesQueryDto,
  UpdateEventEnquiryStatusDto,
} from './dto/event-enquiry.dto';
import { EventEnquiriesService } from './event-enquiries.service';

@ApiTags('Event enquiries')
@Controller('event-enquiries')
export class EventEnquiriesController {
  constructor(private readonly enquiries: EventEnquiriesService) {}

  @Post()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit an event enquiry' })
  create(@Body() dto: CreateEventEnquiryDto) {
    return this.enquiries.create(dto);
  }
}

@ApiTags('Admin — Event enquiries')
@ApiBearerAuth()
@Controller('admin/event-enquiries')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminEventEnquiriesController {
  constructor(private readonly enquiries: EventEnquiriesService) {}

  @Get()
  @Permissions('bookings.view')
  @ApiOperation({ summary: 'List event enquiries' })
  list(@Query() query: ListEventEnquiriesQueryDto) {
    return this.enquiries.list(query);
  }

  @Patch(':id/status')
  @Permissions('bookings.update')
  @ApiOperation({ summary: 'Update event enquiry status' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventEnquiryStatusDto,
  ) {
    return this.enquiries.updateStatus(id, dto.status);
  }
}
