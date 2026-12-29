import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { trimString } from '../../common/utils/transformers';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({ example: 'reservations.create' })
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @Matches(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/, {
    message:
      'Permission key must use resource.action format (e.g. reservations.create)',
  })
  @MaxLength(120)
  key!: string;

  @ApiPropertyOptional({ example: 'Create reservations' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MaxLength(255)
  description?: string;
}
