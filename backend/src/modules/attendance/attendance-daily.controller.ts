import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { AttendanceDailyService } from './attendance-daily.service';
import { AddPunchDto, ChangePunchDto } from './dto/punch-correction.dto';
import { PunchCorrectionService } from './punch-correction.service';
import { MarkLeaveDto } from './dto/leave.dto';
import { LeaveService } from './leave.service';

@ApiTags('Attendance records')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/daily')
export class AttendanceDailyController {
  constructor(private readonly service: AttendanceDailyService, private readonly corrections: PunchCorrectionService, private readonly leaves: LeaveService) {}

  @Get()
  day(@Query('companyId') companyId: string, @Query('date') date: string) {
    return this.service.day(companyId, date);
  }

  @Get('month')
  month(@Query('companyId') companyId: string, @Query('from') from: string, @Query('to') to: string) {
    return this.service.month(companyId, from, to);
  }

  @Post('leave')
  mark(@Body() dto: MarkLeaveDto, @CurrentUser() user: AuthUser) {
    return this.leaves.mark(dto, user);
  }

  @Delete('leave/:id')
  unmark(@Param('id') id: string, @Query('companyId') companyId: string, @CurrentUser() user: AuthUser) {
    return this.leaves.remove(id, companyId, user);
  }

  @Post('punches')
  add(@Body() dto: AddPunchDto, @CurrentUser() user: AuthUser) {
    return this.corrections.add(dto, user);
  }

  @Patch('punches/:id')
  change(@Param('id') id: string, @Body() dto: ChangePunchDto, @CurrentUser() user: AuthUser) {
    return this.corrections.change(id, dto, user);
  }
}
