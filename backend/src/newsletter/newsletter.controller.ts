import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import {
  ListSubscribersQueryDto,
  SubscribeNewsletterDto,
} from './dto/newsletter.dto';
import { NewsletterService } from './newsletter.service';

@ApiTags('Newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Subscribe an email address to the newsletter' })
  subscribe(@Body() dto: SubscribeNewsletterDto) {
    return this.newsletter.subscribe(dto.email);
  }
}

@ApiTags('Admin — Newsletter')
@ApiBearerAuth()
@Controller('admin/newsletter')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminNewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Get()
  @Permissions('content.newsletter.view')
  @ApiOperation({ summary: 'List newsletter subscribers' })
  list(@Query() query: ListSubscribersQueryDto) {
    return this.newsletter.list(query);
  }

  @Patch(':id/unsubscribe')
  @Permissions('content.newsletter.manage')
  @ApiOperation({ summary: 'Mark a subscriber as unsubscribed' })
  unsubscribe(@Param('id', ParseUUIDPipe) id: string) {
    return this.newsletter.unsubscribe(id);
  }

  @Delete(':id')
  @Permissions('content.newsletter.manage')
  @ApiOperation({ summary: 'Delete a subscriber' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.newsletter.remove(id);
  }
}
