import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { AddEmployeeFormController } from './add-employee-form.controller';
import { AddEmployeeFormService } from './add-employee-form.service';

@Module({
  imports: [PrismaModule],
  controllers: [AddEmployeeFormController],
  providers: [AddEmployeeFormService],
  exports: [AddEmployeeFormService],
})
export class AddEmployeeFormModule {}
