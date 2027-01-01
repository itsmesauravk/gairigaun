import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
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

export const BOOKING_TYPES = ['stay', 'package', 'event', 'general'] as const;
export const BOOKING_INTENTS = ['booking', 'enquiry'] as const;
export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rejected',
] as const;
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export class AvailabilityDto {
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
}

export class CreateReservationDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(PHONE_PATTERN, { message: 'Please enter a valid phone number.' })
  phone?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  interest?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  villa?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  package?: string;

  @ApiPropertyOptional({ enum: BOOKING_TYPES })
  @IsOptional()
  @IsIn(BOOKING_TYPES)
  type?: (typeof BOOKING_TYPES)[number];

  @ApiPropertyOptional({
    enum: BOOKING_INTENTS,
    default: 'enquiry',
    description:
      "'booking' is a booking request: it can be pending and only holds dates once confirmed. 'enquiry' only asks for information and never holds dates. Stay requests default to 'enquiry'; other types are always enquiries.",
  })
  @IsOptional()
  @IsIn(BOOKING_INTENTS, {
    message: "Intent must be 'booking' or 'enquiry'.",
  })
  intent?: (typeof BOOKING_INTENTS)[number];
}

export class CreateAdminBookingDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  guestName!: string;

  @ApiProperty()
  @IsEmail()
  guestEmail!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  guestPhone?: string;

  @ApiProperty({ enum: BOOKING_TYPES })
  @IsIn(BOOKING_TYPES)
  type!: (typeof BOOKING_TYPES)[number];

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  item!: string;

  @ApiProperty({ example: '2027-01-08' })
  @Matches(ISO_DATE_PATTERN)
  checkIn!: string;

  @ApiProperty({ example: '2027-01-10' })
  @Matches(ISO_DATE_PATTERN)
  checkOut!: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  @Max(1000)
  guests!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  amount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  deposit?: number;

  @ApiPropertyOptional({ enum: BOOKING_STATUSES })
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: (typeof BOOKING_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    description: 'Internal admin-only notes, never shown to guests.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  villaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  packageId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  eventId?: string;
}

export class UpdateBookingDto extends PartialType(CreateAdminBookingDto) {}

export class UpdateBookingStatusDto {
  @ApiProperty({ enum: BOOKING_STATUSES })
  @IsIn(BOOKING_STATUSES)
  status!: (typeof BOOKING_STATUSES)[number];
}

export class ListBookingsQueryDto {
  @ApiPropertyOptional({ enum: BOOKING_STATUSES })
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: (typeof BOOKING_STATUSES)[number];

  @ApiPropertyOptional({ enum: BOOKING_TYPES })
  @IsOptional()
  @IsIn(BOOKING_TYPES)
  type?: (typeof BOOKING_TYPES)[number];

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
