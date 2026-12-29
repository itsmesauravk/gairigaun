import { IsIn, IsOptional } from 'class-validator';
import { IMAGE_FOLDERS, type ImageFolder } from '../storage.constants';

export class UploadImageDto {
  @IsOptional()
  @IsIn([...IMAGE_FOLDERS])
  folder?: ImageFolder;
}
