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
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UsersService } from './users.service';

@ApiTags('Admins')
@ApiBearerAuth()
@Controller('admins')
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard)
export class AdminsController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Permissions('team.view')
  @ApiOperation({ summary: 'List users with their roles and permissions' })
  list() {
    return this.users.listUsers();
  }

  @Post()
  @Roles('super_admin')
  @ApiOperation({ summary: 'Create an admin and optionally assign roles' })
  create(@Body() dto: CreateAdminDto) {
    return this.users.createAdmin(dto);
  }

  @Patch(':id/roles')
  @Roles('super_admin')
  @ApiOperation({ summary: 'Replace the roles assigned to a user' })
  assignRoles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignRolesDto,
  ) {
    return this.users.assignRoles(id, dto);
  }
}
