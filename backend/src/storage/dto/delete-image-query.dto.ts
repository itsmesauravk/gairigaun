import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class DeleteImageQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  key!: string;
}
