import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { trimString } from '../../common/utils/transformers';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Operations Admin' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  displayName?: string;

  @ApiPropertyOptional({ description: 'Current password for verification' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  currentPassword?: string;

  @ApiPropertyOptional({ example: 'NewStrongPass123!', minLength: 10 })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(128)
  newPassword?: string;
}
