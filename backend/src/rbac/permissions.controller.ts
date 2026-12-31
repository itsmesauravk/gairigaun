import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { RbacService } from './rbac.service';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
@UseGuards(AuthGuard, PermissionsGuard)
export class PermissionsController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  @Permissions('team.view')
  @ApiOperation({ summary: 'List permissions' })
  list() {
    return this.rbac.listPermissions();
  }

  @Get('catalog')
  @Permissions('team.view')
  @ApiOperation({
    summary: 'List the supported permission catalog enforced by the app',
  })
  catalog() {
    return this.rbac.listPermissionCatalog();
  }

  @Post()
  @Permissions('team.manage')
  @ApiOperation({ summary: 'Create a supported permission' })
  create(@Body() dto: CreatePermissionDto) {
    return this.rbac.createPermission(dto);
  }
}
