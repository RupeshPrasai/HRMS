import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { LocationService } from './location.service';
import { LocationController } from './location.controller';

@Module({
  imports: [PrismaModule],
  controllers: [LocationController],
  providers: [LocationService],
  exports: [LocationService],
})
export class LocationModule {}
