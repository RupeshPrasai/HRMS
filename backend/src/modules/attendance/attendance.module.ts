import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { AttendanceDeviceService } from './attendance-device.service';
import { AttendanceDeviceController } from './attendance-device.controller';
import { AttendanceEnrollmentService } from './attendance-enrollment.service';
import { AttendanceEnrollmentController } from './attendance-enrollment.controller';
import { ConnectorService } from './connector/connector.service';
import { ConnectorSyncService } from './connector/connector-sync.service';
import { ConnectorReleasesService } from './connector/connector-releases.service';
import { ConnectorAdminController } from './connector/connector-admin.controller';
import { ConnectorPublicController } from './connector/connector-public.controller';

@Module({
  imports: [PrismaModule],
  controllers: [
    AttendanceDeviceController,
    AttendanceEnrollmentController,
    ConnectorAdminController,
    ConnectorPublicController,
  ],
  providers: [AttendanceDeviceService, AttendanceEnrollmentService, ConnectorService, ConnectorReleasesService, ConnectorSyncService],
  exports: [AttendanceDeviceService, AttendanceEnrollmentService],
})
export class AttendanceModule {}
