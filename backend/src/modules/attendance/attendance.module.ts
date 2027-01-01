import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { HolidayModule } from '../holiday/holiday.module';
import { AttendanceDeviceService } from './attendance-device.service';
import { AttendanceDeviceController } from './attendance-device.controller';
import { AttendanceEnrollmentService } from './attendance-enrollment.service';
import { AttendanceEnrollmentController } from './attendance-enrollment.controller';
import { ConnectorService } from './connector/connector.service';
import { AttendanceDailyController } from './attendance-daily.controller';
import { AttendanceDailyService } from './attendance-daily.service';
import { PunchCorrectionService } from './punch-correction.service';
import { LeaveService } from './leave.service';
import { AttendancePolicyService } from './policy.service';
import { AttendancePolicyController } from './attendance-policy.controller';
import { DevicePushController } from './push/device-push.controller';
import { DevicePushService } from './push/device-push.service';
import { ConnectorSyncService } from './connector/connector-sync.service';
import { ConnectorReleasesService } from './connector/connector-releases.service';
import { ConnectorAdminController } from './connector/connector-admin.controller';
import { ConnectorPublicController } from './connector/connector-public.controller';

@Module({
  imports: [PrismaModule, HolidayModule],
  controllers: [
    AttendanceDeviceController,
    AttendanceEnrollmentController,
    ConnectorAdminController,
    ConnectorPublicController,
    DevicePushController,
    AttendanceDailyController,
    AttendancePolicyController,
  ],
  providers: [AttendanceDeviceService, AttendanceEnrollmentService, ConnectorService, ConnectorReleasesService, ConnectorSyncService, DevicePushService, AttendanceDailyService, PunchCorrectionService, LeaveService, AttendancePolicyService],
  exports: [AttendanceDeviceService, AttendanceEnrollmentService],
})
export class AttendanceModule {}
