import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateVillaDto, UpdateVillaDto } from './dto/villa.dto';
import { VillasService } from './villas.service';

@ApiTags('Villas')
@Controller('villas')
export class VillasController {
  constructor(private readonly villas: VillasService) {}

  @Get()
  @ApiOperation({ summary: 'List published villas' })
  list() {
    return this.villas.listPublic();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a published villa by ID' })
  get(@Param('id') id: string) {
    return this.villas.getPublic(id);
  }
}

@ApiTags('Admin — Villas')
@ApiBearerAuth()
@Controller('admin/villas')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminVillasController {
  constructor(private readonly villas: VillasService) {}

  @Get()
  @Permissions('villas.view')
  @ApiOperation({ summary: 'List all villas' })
  list(@Query('status') status?: string) {
    return this.villas.listAdmin(status);
  }

  @Get(':id')
  @Permissions('villas.view')
  @ApiOperation({ summary: 'Get a villa by ID' })
  get(@Param('id') id: string) {
    return this.villas.getPublicOrAdmin(id);
  }

  @Post()
  @Permissions('villas.manage')
  @ApiOperation({ summary: 'Create a villa' })
  create(@Body() dto: CreateVillaDto) {
    return this.villas.create(dto);
  }

  @Patch(':id')
  @Permissions('villas.manage')
  @ApiOperation({ summary: 'Update a villa' })
  update(@Param('id') id: string, @Body() dto: UpdateVillaDto) {
    return this.villas.update(id, dto);
  }

  @Delete(':id')
  @Permissions('villas.manage')
  @ApiOperation({ summary: 'Delete a villa' })
  remove(@Param('id') id: string) {
    return this.villas.remove(id);
  }
}
