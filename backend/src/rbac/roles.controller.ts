import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { RbacService } from './rbac.service';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
@UseGuards(AuthGuard, RolesGuard)
@Roles('super_admin', 'admin')
export class RolesController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  @ApiOperation({ summary: 'List roles with their permissions' })
  list() {
    return this.rbac.listRoles();
  }

  @Post()
  @Roles('super_admin')
  @ApiOperation({ summary: 'Create a role (super admin only)' })
  create(@Body() dto: CreateRoleDto) {
    return this.rbac.createRole(dto);
  }

  @Patch(':id/permissions')
  @Roles('super_admin')
  @ApiOperation({ summary: 'Replace a role permissions (super admin only)' })
  updatePermissions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRolePermissionsDto,
  ) {
    return this.rbac.updateRolePermissions(id, dto);
  }
}
