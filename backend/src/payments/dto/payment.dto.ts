import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const PAYMENT_METHODS = ['card', 'esewa', 'khalti'] as const;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export class CreatePaymentDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;

  @ApiProperty()
  @Matches(PHONE_PATTERN, { message: 'Please enter a valid phone number.' })
  phone!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  villaId!: string;

  @ApiProperty({ example: '2027-01-08' })
  @Matches(ISO_DATE_PATTERN, { message: 'Please choose a valid date.' })
  arrival!: string;

  @ApiProperty({ example: '2027-01-10' })
  @Matches(ISO_DATE_PATTERN, { message: 'Please choose a valid date.' })
  departure!: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  @Max(8)
  guests!: number;

  @ApiProperty({ enum: PAYMENT_METHODS })
  @IsIn(PAYMENT_METHODS)
  method!: (typeof PAYMENT_METHODS)[number];

  @ApiProperty({ example: 'Card ending 4242' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  paymentDetail!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class ListPaymentsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
