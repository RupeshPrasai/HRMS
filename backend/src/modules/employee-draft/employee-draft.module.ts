import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { EmployeeDraftController } from './employee-draft.controller';
import { EmployeeDraftService } from './employee-draft.service';

@Module({
  imports: [PrismaModule],
  controllers: [EmployeeDraftController],
  providers: [EmployeeDraftService],
})
export class EmployeeDraftModule {}
