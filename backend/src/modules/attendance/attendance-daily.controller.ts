import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { AttendanceDailyService } from './attendance-daily.service';
import { AddPunchDto, IgnorePunchDto } from './dto/punch-correction.dto';
import { PunchCorrectionService } from './punch-correction.service';

@ApiTags('Attendance records')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/daily')
export class AttendanceDailyController {
  constructor(private readonly service: AttendanceDailyService, private readonly corrections: PunchCorrectionService) {}

  @Get()
  day(@Query('companyId') companyId: string, @Query('date') date: string) {
    return this.service.day(companyId, date);
  }

  @Post('punches')
  add(@Body() dto: AddPunchDto, @CurrentUser() user: AuthUser) {
    return this.corrections.add(dto, user);
  }

  @Patch('punches/:id')
  ignore(@Param('id') id: string, @Body() dto: IgnorePunchDto, @CurrentUser() user: AuthUser) {
    return this.corrections.setIgnored(id, dto, user);
  }
}
