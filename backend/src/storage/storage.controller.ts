import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { DeleteImageQueryDto } from './dto/delete-image-query.dto';
import { UploadImageDto } from './dto/upload-image.dto';
import { IMAGE_FOLDERS } from './storage.constants';
import { StorageService } from './storage.service';

@ApiTags('Storage')
@ApiBearerAuth()
@Controller('storage')
@UseGuards(AuthGuard, PermissionsGuard)
@Permissions('storage.manage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Post('images')
  @ApiOperation({ summary: 'Upload an image to object storage (admin only)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        folder: {
          type: 'string',
          enum: [...IMAGE_FOLDERS],
          default: 'general',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 25 * 1024 * 1024, files: 1 },
    }),
  )
  uploadImage(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadImageDto,
  ) {
    if (!file) {
      throw new BadRequestException(
        'An image file is required in the "file" field.',
      );
    }
    return this.storage.uploadImage(file, dto.folder ?? 'general');
  }

  @Delete('images')
  @ApiOperation({ summary: 'Delete an uploaded image by key (admin only)' })
  deleteImage(@Query() query: DeleteImageQueryDto) {
    return this.storage.deleteImage(query.key);
  }
}
