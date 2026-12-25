import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { BusinessUnitController } from './business-unit.controller';
import { BusinessUnitService } from './business-unit.service';

@Module({
  imports: [PrismaModule],
  controllers: [BusinessUnitController],
  providers: [BusinessUnitService],
  exports: [BusinessUnitService],
})
export class BusinessUnitModule {}
