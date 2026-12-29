import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import { randomUUID } from 'node:crypto';
import { Agent as HttpAgent } from 'node:http';
import { Agent as HttpsAgent } from 'node:https';
import type { Readable } from 'node:stream';
import {
  ALLOWED_IMAGE_TYPES,
  IMAGE_FOLDERS,
  type ImageFolder,
} from './storage.constants';

type UploadableImage = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

export type UploadedImage = {
  key: string;
  url: string;
  contentType: string;
  size: number;
};

export type StoredImage = {
  body: Readable;
  contentType: string;
  contentLength?: number;
  etag?: string;
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function matchesImageSignature(mimetype: string, buffer: Buffer): boolean {
  switch (mimetype) {
    case 'image/jpeg':
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case 'image/png':
      return (
        buffer.length >= PNG_SIGNATURE.length &&
        buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
      );
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    default:
      return false;
  }
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value?.trim()) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null = null;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;
  private readonly keyPrefix: string;
  private readonly maxUploadBytes: number;
  private readonly maxUploadMb: number;

  constructor(config: ConfigService) {
    const endpoint = config.get<string>('STORAGE_ENDPOINT')?.trim();
    const region = config.get<string>('STORAGE_REGION')?.trim() || 'auto';
    const bucket = config.get<string>('STORAGE_BUCKET')?.trim();
    const accessKeyId = config.get<string>('STORAGE_ACCESS_KEY_ID')?.trim();
    const secretAccessKey = config
      .get<string>('STORAGE_SECRET_ACCESS_KEY')
      ?.trim();
    const publicBaseUrl = config
      .get<string>('STORAGE_PUBLIC_BASE_URL')
      ?.trim()
      .replace(/\/+$/, '');
    const keyPrefix = config
      .get<string>('STORAGE_KEY_PREFIX')
      ?.trim()
      .replace(/^\/+|\/+$/g, '');

    const configured = Boolean(
      endpoint && bucket && accessKeyId && secretAccessKey && publicBaseUrl,
    );

    const configuredMaxMb = Number(
      config.get<string>('STORAGE_MAX_UPLOAD_MB') ?? '5',
    );
    this.maxUploadMb =
      Number.isFinite(configuredMaxMb) && configuredMaxMb > 0
        ? configuredMaxMb
        : 5;
    this.maxUploadBytes = Math.floor(this.maxUploadMb * 1024 * 1024);
    this.bucket = bucket ?? '';
    this.publicBaseUrl = publicBaseUrl ?? '';
    this.keyPrefix = keyPrefix ?? '';

    if (configured && endpoint && accessKeyId && secretAccessKey) {
      // Default to IPv4 because some networks have broken IPv6 routes to
      // object-storage endpoints, which can stall Node's happy-eyeballs
      // connection attempts. Set STORAGE_IP_FAMILY=6 on IPv6-only hosts.
      const family =
        config.get<string>('STORAGE_IP_FAMILY')?.trim() === '6' ? 6 : 4;
      const httpAgent = new HttpAgent({ keepAlive: true, family });
      const httpsAgent = new HttpsAgent({ keepAlive: true, family });

      this.client = new S3Client({
        endpoint,
        region,
        forcePathStyle: parseBoolean(
          config.get<string>('STORAGE_FORCE_PATH_STYLE'),
          true,
        ),
        credentials: { accessKeyId, secretAccessKey },
        // S3-compatible providers (Backblaze B2, Cloudflare R2) reject or
        // mishandle some optional flexible-checksum headers.
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        maxAttempts: 3,
        requestHandler: new NodeHttpHandler({
          httpAgent,
          httpsAgent,
          connectionTimeout: 10_000,
          requestTimeout: 30_000,
        }),
      });
    } else {
      this.logger.warn(
        'Image storage is not configured. Set STORAGE_* variables to enable uploads.',
      );
    }
  }

  get isConfigured(): boolean {
    return this.client !== null;
  }

  private requireClient(): S3Client {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Image storage is not configured. Set STORAGE_* environment variables on the backend.',
      );
    }
    return this.client;
  }

  async uploadImage(
    file: UploadableImage,
    folder: ImageFolder = 'general',
  ): Promise<UploadedImage> {
    const client = this.requireClient();

    if (!file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('The uploaded file is empty.');
    }

    const mimetype = file.mimetype.toLowerCase();
    const extension =
      ALLOWED_IMAGE_TYPES[mimetype as keyof typeof ALLOWED_IMAGE_TYPES];
    if (!extension) {
      throw new BadRequestException(
        'Unsupported image type. Use JPEG, PNG, WebP or GIF.',
      );
    }

    if (file.size > this.maxUploadBytes) {
      throw new BadRequestException(
        `Image must be ${this.maxUploadMb} MB or smaller.`,
      );
    }

    if (!matchesImageSignature(mimetype, file.buffer)) {
      throw new BadRequestException(
        'The uploaded file does not match a supported image format.',
      );
    }

    const safeFolder = IMAGE_FOLDERS.includes(folder) ? folder : 'general';
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const key = [
      this.keyPrefix,
      'images',
      safeFolder,
      String(year),
      month,
      `${randomUUID()}.${extension}`,
    ]
      .filter(Boolean)
      .join('/');

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: mimetype,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to upload image to storage: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException('Image upload failed. Please try again.');
    }

    return {
      key,
      url: `${this.publicBaseUrl}/${key}`,
      contentType: mimetype,
      size: file.size,
    };
  }

  private normalizeKey(key: string, requireImagePath = false): string {
    const normalized = key.trim();

    if (
      !normalized ||
      normalized.startsWith('/') ||
      normalized.includes('\\') ||
      normalized.split('/').includes('..') ||
      !/^[a-zA-Z0-9/_\-.]+$/.test(normalized)
    ) {
      throw new BadRequestException('Invalid storage key.');
    }

    if (requireImagePath) {
      const expectedPrefix = this.keyPrefix
        ? `${this.keyPrefix}/images/`
        : 'images/';
      if (
        !normalized.startsWith(expectedPrefix) ||
        !/\.(jpe?g|png|webp|gif)$/i.test(normalized)
      ) {
        throw new BadRequestException('Invalid media key.');
      }
    }

    return normalized;
  }

  async deleteImage(key: string): Promise<{ key: string; deleted: boolean }> {
    const client = this.requireClient();
    const normalized = this.normalizeKey(key);

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: normalized,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete image from storage: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException('Image deletion failed. Please try again.');
    }

    return { key: normalized, deleted: true };
  }

  async getImage(key: string): Promise<StoredImage> {
    const client = this.requireClient();
    const normalized = this.normalizeKey(key, true);

    try {
      const result = await client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: normalized,
        }),
      );
      if (!result.Body) {
        throw new NotFoundException('Image not found.');
      }
      return {
        body: result.Body as Readable,
        contentType: result.ContentType ?? 'application/octet-stream',
        contentLength: result.ContentLength,
        etag: result.ETag,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      const status = (error as { $metadata?: { httpStatusCode?: number } })
        ?.$metadata?.httpStatusCode;
      if (status === 404) {
        throw new NotFoundException('Image not found.');
      }
      this.logger.error(
        `Failed to load image from storage: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException('Image could not be loaded.');
    }
  }
}
