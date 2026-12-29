import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminVillasController, VillasController } from './villas.controller';
import { VillasService } from './villas.service';

@Module({
  imports: [AuthModule],
  controllers: [VillasController, AdminVillasController],
  providers: [VillasService],
  exports: [VillasService],
})
export class VillasModule {}
