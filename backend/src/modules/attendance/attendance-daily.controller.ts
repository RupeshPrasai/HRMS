import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { AttendanceDailyService } from './attendance-daily.service';

@ApiTags('Attendance records')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/daily')
export class AttendanceDailyController {
  constructor(private readonly service: AttendanceDailyService) {}

  @Get()
  day(@Query('companyId') companyId: string, @Query('date') date: string) {
    return this.service.day(companyId, date);
  }
}
