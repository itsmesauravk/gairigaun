import { Body, Controller, Get, Patch, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import {
  UpdateNotificationsDto,
  UpdatePageSectionsDto,
  UpdateSettingsDto,
} from './dto/settings.dto';
import { SettingsService } from './settings.service';

@ApiTags('Site')
@Controller('site')
export class SiteController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Public client profile and site settings' })
  async get() {
    return { profile: await this.settings.getPublicProfile() };
  }
}

@ApiTags('Admin — Settings')
@ApiBearerAuth()
@Controller('admin/settings')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @Permissions('settings.view')
  @ApiOperation({ summary: 'Get workspace settings' })
  get() {
    return this.settings.getAdminSettings();
  }

  @Put()
  @Permissions('settings.manage')
  @ApiOperation({ summary: 'Update workspace settings' })
  update(@Body() dto: UpdateSettingsDto) {
    return this.settings.update(dto);
  }

  @Put('page-sections')
  @Permissions('settings.manage')
  @ApiOperation({ summary: 'Update public page section visibility' })
  updatePageSections(@Body() dto: UpdatePageSectionsDto) {
    return this.settings.updatePageSections(dto.features);
  }

  @Patch('notifications')
  @Permissions('settings.manage')
  @ApiOperation({ summary: 'Update notification preferences' })
  updateNotifications(@Body() dto: UpdateNotificationsDto) {
    const notifications = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => typeof value === 'boolean'),
    ) as Record<string, boolean>;
    return this.settings.updateNotifications(notifications);
  }
}
