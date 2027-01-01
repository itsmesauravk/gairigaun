import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional } from 'class-validator';

export class UpdatePageSectionsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'boolean' },
  })
  @IsObject()
  features!: Record<string, unknown>;
}

export class UpdateSettingsDto {
  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  clientProfile?: Record<string, unknown>;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  notifications?: Record<string, boolean>;
}

export class UpdateNotificationsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  newBooking?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pendingReminder?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  weeklySummary?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  productUpdates?: boolean;
}
