import { Module } from '@nestjs/common';
import { EmployeeService } from './employee.service';
import { EmployeeController } from './employee.controller';
import { PrismaModule } from '@/common/database/prisma.module';
import { AccessLevelModule } from '@/modules/access-level/access-level.module';

@Module({
  imports: [PrismaModule, AccessLevelModule],
  providers: [EmployeeService],
  controllers: [EmployeeController],
  exports: [EmployeeService],
})
export class EmployeeModule {}
