import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RbacService } from './rbac.service';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
@UseGuards(AuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  @Permissions('team.view')
  @ApiOperation({ summary: 'List roles with their permissions' })
  list() {
    return this.rbac.listRoles();
  }

  @Post()
  @Permissions('team.manage')
  @ApiOperation({ summary: 'Create a role' })
  create(@Body() dto: CreateRoleDto) {
    return this.rbac.createRole(dto);
  }

  @Patch(':id')
  @Permissions('team.manage')
  @ApiOperation({ summary: 'Update a role name, description or permissions' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto) {
    return this.rbac.updateRole(id, dto);
  }

  @Patch(':id/permissions')
  @Permissions('team.manage')
  @ApiOperation({ summary: 'Replace a role permissions' })
  updatePermissions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRolePermissionsDto,
  ) {
    return this.rbac.updateRolePermissions(id, dto);
  }

  @Delete(':id')
  @Permissions('team.manage')
  @ApiOperation({ summary: 'Delete an unused custom role' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rbac.deleteRole(id);
  }
}
