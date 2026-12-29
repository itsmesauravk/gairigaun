import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { BookingsService } from '../bookings/bookings.service';

@ApiTags('Admin — Dashboard')
@ApiBearerAuth()
@Controller('admin/dashboard')
@UseGuards(AuthGuard, PermissionsGuard)
export class DashboardController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  @Permissions('bookings.view')
  @ApiOperation({
    summary: 'Workspace stats, booking trend, booking mix and recent bookings',
  })
  get() {
    return this.bookings.dashboardStats();
  }
}
