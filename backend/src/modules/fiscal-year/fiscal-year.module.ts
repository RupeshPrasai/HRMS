import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { FiscalYearController } from './fiscal-year.controller';
import { FiscalYearService } from './fiscal-year.service';

@Module({
  imports: [PrismaModule],
  controllers: [FiscalYearController],
  providers: [FiscalYearService],
})
export class FiscalYearModule {}
