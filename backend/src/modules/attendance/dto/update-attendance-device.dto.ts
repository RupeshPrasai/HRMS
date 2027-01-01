import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateAttendanceDeviceDto } from './create-attendance-device.dto';

/** The company of a device does not change. The comm key is written only when sent. */
export class UpdateAttendanceDeviceDto extends PartialType(OmitType(CreateAttendanceDeviceDto, ['company_id'] as const)) {}
