import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { AttendanceEnrollmentService } from './attendance-enrollment.service';
import { CreateEnrollmentDto, EndEnrollmentDto } from './dto';

@ApiTags('Attendance enrollments')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/enrollments')
export class AttendanceEnrollmentController {
  constructor(private readonly service: AttendanceEnrollmentService) {}

  @Get('overview')
  overview(@Query('companyId') companyId: string) {
    return this.service.overview(companyId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Get()
  forEmployee(@Query('employeeId') employeeId: string) {
    return this.service.findForEmployee(employeeId);
  }

  @Post()
  create(@Body() dto: CreateEnrollmentDto) {
    return this.service.create(dto);
  }

  @Patch(':id/end')
  end(@Param('id') id: string, @Body() dto: EndEnrollmentDto) {
    return this.service.end(id, dto.end_date);
  }
}
