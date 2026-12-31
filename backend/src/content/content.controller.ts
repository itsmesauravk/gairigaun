import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import {
  CreateGalleryCategoryDto,
  CreateGalleryItemDto,
  CreateJournalPostDto,
  CreateSiteEventDto,
  UpdateGalleryCategoryDto,
  UpdateGalleryItemDto,
  UpdateJournalPostDto,
  UpdateSiteEventDto,
} from './dto/content.dto';
import { EventsService } from './events.service';
import { GalleryService } from './gallery.service';
import { JournalService } from './journal.service';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'List published site events' })
  async list() {
    return { events: await this.events.listPublic() };
  }
}

@ApiTags('Gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  @ApiOperation({ summary: 'List published gallery items and categories' })
  async list() {
    const [items, categories] = await Promise.all([
      this.gallery.listPublic(),
      this.gallery.listCategories(),
    ]);
    return { items, categories };
  }
}

@ApiTags('Journal')
@Controller('journal')
export class JournalController {
  constructor(private readonly journal: JournalService) {}

  @Get()
  @ApiOperation({ summary: 'List published journal posts' })
  async list() {
    return { posts: await this.journal.listPublic() };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a published journal post' })
  get(@Param('id') id: string) {
    return this.journal.getPublic(id);
  }
}

@ApiTags('Admin — Events')
@ApiBearerAuth()
@Controller('admin/events')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminEventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @Permissions('content.events.view')
  @ApiOperation({ summary: 'List all site events' })
  async list() {
    return { events: await this.events.listAdmin() };
  }

  @Post()
  @Permissions('content.events.create')
  @ApiOperation({ summary: 'Create a site event' })
  create(@Body() dto: CreateSiteEventDto) {
    return this.events.create(dto);
  }

  @Patch(':id')
  @Permissions('content.events.update')
  @ApiOperation({ summary: 'Update a site event' })
  update(@Param('id') id: string, @Body() dto: UpdateSiteEventDto) {
    return this.events.update(id, dto);
  }

  @Delete(':id')
  @Permissions('content.events.delete')
  @ApiOperation({ summary: 'Delete a site event' })
  remove(@Param('id') id: string) {
    return this.events.remove(id);
  }
}

@ApiTags('Admin — Gallery')
@ApiBearerAuth()
@Controller('admin/gallery')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminGalleryController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  @Permissions('content.gallery.view')
  @ApiOperation({ summary: 'List all gallery items' })
  async list() {
    return { items: await this.gallery.listAdmin() };
  }

  @Post()
  @Permissions('content.gallery.create')
  @ApiOperation({ summary: 'Create a gallery item' })
  create(@Body() dto: CreateGalleryItemDto) {
    return this.gallery.create(dto);
  }

  @Patch(':id')
  @Permissions('content.gallery.update')
  @ApiOperation({ summary: 'Update a gallery item' })
  update(@Param('id') id: string, @Body() dto: UpdateGalleryItemDto) {
    return this.gallery.update(id, dto);
  }

  @Delete(':id')
  @Permissions('content.gallery.delete')
  @ApiOperation({ summary: 'Delete a gallery item' })
  remove(@Param('id') id: string) {
    return this.gallery.remove(id);
  }
}

@ApiTags('Admin — Gallery')
@ApiBearerAuth()
@Controller('admin/gallery-categories')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminGalleryCategoriesController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  @Permissions('content.gallery.view')
  @ApiOperation({ summary: 'List gallery categories' })
  async list() {
    return { categories: await this.gallery.listCategories() };
  }

  @Post()
  @Permissions('content.gallery.update')
  @ApiOperation({ summary: 'Create a gallery category' })
  create(@Body() dto: CreateGalleryCategoryDto) {
    return this.gallery.createCategory(dto);
  }

  @Patch(':id')
  @Permissions('content.gallery.update')
  @ApiOperation({ summary: 'Rename a gallery category' })
  update(@Param('id') id: string, @Body() dto: UpdateGalleryCategoryDto) {
    return this.gallery.updateCategory(id, dto);
  }

  @Delete(':id')
  @Permissions('content.gallery.update')
  @ApiOperation({ summary: 'Delete a gallery category' })
  remove(@Param('id') id: string) {
    return this.gallery.removeCategory(id);
  }
}

@ApiTags('Admin — Journal')
@ApiBearerAuth()
@Controller('admin/journal')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminJournalController {
  constructor(private readonly journal: JournalService) {}

  @Get()
  @Permissions('content.journal.view')
  @ApiOperation({ summary: 'List all journal posts' })
  async list() {
    return { posts: await this.journal.listAdmin() };
  }

  @Post()
  @Permissions('content.journal.create')
  @ApiOperation({ summary: 'Create a journal post' })
  create(@Body() dto: CreateJournalPostDto) {
    return this.journal.create(dto);
  }

  @Patch(':id')
  @Permissions('content.journal.update')
  @ApiOperation({ summary: 'Update a journal post' })
  update(@Param('id') id: string, @Body() dto: UpdateJournalPostDto) {
    return this.journal.update(id, dto);
  }

  @Delete(':id')
  @Permissions('content.journal.delete')
  @ApiOperation({ summary: 'Delete a journal post' })
  remove(@Param('id') id: string) {
    return this.journal.remove(id);
  }
}
