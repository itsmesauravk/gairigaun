import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { RbacService } from './rbac.service';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
@UseGuards(AuthGuard, RolesGuard)
@Roles('super_admin', 'admin')
export class PermissionsController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  @ApiOperation({ summary: 'List permissions' })
  list() {
    return this.rbac.listPermissions();
  }

  @Post()
  @Roles('super_admin')
  @ApiOperation({ summary: 'Create a permission (super admin only)' })
  create(@Body() dto: CreatePermissionDto) {
    return this.rbac.createPermission(dto);
  }
}
