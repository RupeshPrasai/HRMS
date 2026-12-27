import { Module } from '@nestjs/common';
import { DepartmentService } from './department.service';
import { DepartmentController } from './department.controller';
import { OrgDepartmentService } from './org-department.service';
import { OrgDepartmentController } from './org-department.controller';
import { PrismaModule } from '@/common/database/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [DepartmentService, OrgDepartmentService],
  controllers: [DepartmentController, OrgDepartmentController],
  exports: [DepartmentService],
})
export class DepartmentModule {}
