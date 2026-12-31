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
  CreateReviewDto,
  ListReviewsQueryDto,
  UpdateReviewStatusDto,
} from './dto/review.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ApiOperation({ summary: 'List approved guest reviews' })
  async list() {
    return { reviews: await this.reviews.listPublic() };
  }

  @Post()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit a guest review' })
  async create(@Body() dto: CreateReviewDto) {
    const review = await this.reviews.create(dto);
    return { ok: true, review };
  }
}

@ApiTags('Admin — Reviews')
@ApiBearerAuth()
@Controller('admin/reviews')
@UseGuards(AuthGuard, PermissionsGuard)
export class AdminReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @Permissions('content.reviews.view')
  @ApiOperation({ summary: 'List reviews with moderation filters' })
  list(@Query() query: ListReviewsQueryDto) {
    return this.reviews.listAdmin(query);
  }

  @Post()
  @Permissions('content.reviews.create')
  @ApiOperation({ summary: 'Create a review from the admin workspace' })
  create(@Body() dto: CreateReviewDto) {
    return this.reviews.create(dto);
  }

  @Patch(':id/status')
  @Permissions('content.reviews.update')
  @ApiOperation({ summary: 'Approve, reject or reset a review' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReviewStatusDto,
  ) {
    return this.reviews.updateStatus(id, dto.status);
  }

  @Delete(':id')
  @Permissions('content.reviews.delete')
  @ApiOperation({ summary: 'Delete a review' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.remove(id);
  }
}
