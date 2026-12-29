import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class SubscribeNewsletterDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;
}

export class ListSubscribersQueryDto {
  @ApiPropertyOptional({ enum: ['active', 'unsubscribed'] })
  @IsOptional()
  @IsIn(['active', 'unsubscribed'])
  status?: 'active' | 'unsubscribed';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
