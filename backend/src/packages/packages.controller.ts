import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import {
  CreatePackageDto,
  UpdatePackageDto,
  UpdatePackagesDto,
} from './dto/package.dto';
import { PackagesService } from './packages.service';

@ApiTags('Packages')
@Controller('packages')
export class PackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Get()
  @ApiOperation({ summary: 'List active packages' })
  async list() {
    return { packages: await this.packages.listPublic() };
  }
}

@ApiTags('Admin — Packages')
@ApiBearerAuth()
@Controller('admin/packages')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminPackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Get()
  @Permissions('packages.view')
  @ApiOperation({ summary: 'List all packages' })
  async list() {
    return { packages: await this.packages.listAdmin() };
  }

  @Put()
  @Permissions('packages.manage')
  @ApiOperation({ summary: 'Replace the full package list' })
  async replace(@Body() dto: UpdatePackagesDto) {
    const packages = await this.packages.replaceAll(dto);
    return { ok: true, packages };
  }

  @Post()
  @Permissions('packages.manage')
  @ApiOperation({ summary: 'Create a package' })
  create(@Body() dto: CreatePackageDto) {
    return this.packages.create(dto);
  }

  @Patch(':id')
  @Permissions('packages.manage')
  @ApiOperation({ summary: 'Update a package' })
  update(@Param('id') id: string, @Body() dto: UpdatePackageDto) {
    return this.packages.update(id, dto);
  }

  @Delete(':id')
  @Permissions('packages.manage')
  @ApiOperation({ summary: 'Delete a package' })
  remove(@Param('id') id: string) {
    return this.packages.remove(id);
  }
}
