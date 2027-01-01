import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResendOtpDto {
  @ApiProperty({ description: 'Challenge token returned by login' })
  @IsString()
  @IsNotEmpty()
  challengeToken!: string;
}
