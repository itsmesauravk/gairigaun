import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { trimString } from '../../common/utils/transformers';
import {
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'reservations_manager' })
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/, {
    message:
      'Role name must start with a lowercase letter and use only lowercase letters, numbers, or underscores (for example, journal_manager)',
  })
  @MaxLength(60)
  name!: string;

  @ApiPropertyOptional({ example: 'Manages reservations and availability' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Permission IDs to grant to the role',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  permissionIds?: string[];
}
