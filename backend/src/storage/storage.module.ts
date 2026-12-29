import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaController } from './media.controller';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [AuthModule],
  controllers: [StorageController, MediaController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
