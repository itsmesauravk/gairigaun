import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { StorageService } from './storage.service';

@ApiTags('Media')
@Controller('media')
export class MediaController {
  constructor(private readonly storage: StorageService) {}

  @Get('*path')
  @ApiOperation({
    summary: 'Serve an uploaded image from private storage (public, cacheable)',
  })
  async serve(
    @Param('path') path: string | string[],
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = Array.isArray(path) ? path.join('/') : path;
    const image = await this.storage.getImage(key);

    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (image.etag) res.setHeader('ETag', image.etag);

    if (!image.body) {
      throw new NotFoundException('Image not found.');
    }

    return new StreamableFile(image.body, {
      type: image.contentType,
      length: image.contentLength,
    });
  }
}
