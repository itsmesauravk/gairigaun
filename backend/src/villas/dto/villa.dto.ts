import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const VILLA_STATUSES = ['published', 'draft'] as const;

export class CreateVillaDto {
  @ApiPropertyOptional({ description: 'Optional stable slug ID' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  id?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(160)
  tagline!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  details?: string[];

  @ApiProperty({ example: 7500 })
  @IsInt()
  @Min(0)
  rate!: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  sleeps!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  badge?: string;

  @ApiPropertyOptional({ enum: VILLA_STATUSES })
  @IsOptional()
  @IsIn(VILLA_STATUSES)
  status?: (typeof VILLA_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateVillaDto extends PartialType(CreateVillaDto) {}
