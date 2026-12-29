import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  AdminPackagesController,
  PackagesController,
} from './packages.controller';
import { PackagesService } from './packages.service';

@Module({
  imports: [AuthModule],
  controllers: [PackagesController, AdminPackagesController],
  providers: [PackagesService],
  exports: [PackagesService],
})
export class PackagesModule {}
