import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const CONTENT_STATUSES = ['published', 'draft'] as const;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class CreateSiteEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  id?: string;

  @ApiProperty({ example: '2027-01-01' })
  @Matches(ISO_DATE_PATTERN, { message: 'Please choose a valid date.' })
  date!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(80)
  time!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(80)
  category!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  price?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  image?: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  enquiryType!: string;

  @ApiPropertyOptional({ enum: CONTENT_STATUSES })
  @IsOptional()
  @IsIn(CONTENT_STATUSES)
  status?: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateSiteEventDto extends PartialType(CreateSiteEventDto) {}

export class CreateGalleryItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  id?: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  src!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  alt!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  caption!: string;

  @ApiProperty({ example: 'stay' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  category!: string;

  @ApiPropertyOptional({ enum: ['wide', 'tall'] })
  @IsOptional()
  @IsIn(['wide', 'tall'])
  span?: 'wide' | 'tall';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  videoSrc?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  poster?: string;

  @ApiPropertyOptional({ enum: CONTENT_STATUSES })
  @IsOptional()
  @IsIn(CONTENT_STATUSES)
  status?: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional({
    description: 'Pinned items appear first in the admin and public gallery.',
  })
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateGalleryItemDto extends PartialType(CreateGalleryItemDto) {}

export class CreateGalleryCategoryDto {
  @ApiProperty({ example: 'Dining' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;
}

export class UpdateGalleryCategoryDto {
  @ApiProperty({ example: 'Dining' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;
}

export class CreateJournalPostDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  id?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(600)
  excerpt!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(80)
  category!: string;

  @ApiProperty({ example: '2026-11-18' })
  @Matches(ISO_DATE_PATTERN, { message: 'Please choose a valid date.' })
  date!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  readTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  image?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  body?: string[];

  @ApiPropertyOptional({ enum: CONTENT_STATUSES })
  @IsOptional()
  @IsIn(CONTENT_STATUSES)
  status?: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateJournalPostDto extends PartialType(CreateJournalPostDto) {}
