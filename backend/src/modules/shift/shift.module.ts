import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { BreakPolicyService } from './break-policy.service';
import { AssignmentController, BreakPolicyController, RotationController, ShiftTemplateController } from './shift.controller';
import { HolidayModule } from '../holiday/holiday.module';
import { AssignmentService } from './assignment.service';
import { ScheduleService } from './schedule.service';
import { ShiftTemplateService } from './shift-template.service';

@Module({
  imports: [PrismaModule, HolidayModule],
  controllers: [BreakPolicyController, ShiftTemplateController, RotationController, AssignmentController],
  providers: [BreakPolicyService, ShiftTemplateService, ScheduleService, AssignmentService],
})
export class ShiftModule {}
