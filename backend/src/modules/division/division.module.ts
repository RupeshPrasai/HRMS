import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { DivisionController } from './division.controller';
import { DivisionService } from './division.service';

@Module({
  imports: [PrismaModule],
  controllers: [DivisionController],
  providers: [DivisionService],
  exports: [DivisionService],
})
export class DivisionModule {}
