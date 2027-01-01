import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { AttendanceDeviceService } from './attendance-device.service';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto';

@ApiTags('Attendance devices')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/devices')
export class AttendanceDeviceController {
  constructor(private readonly service: AttendanceDeviceService) {}

  @Get()
  findAll(@Query('companyId') companyId?: string) {
    return this.service.findAll(companyId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateAttendanceDeviceDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAttendanceDeviceDto) {
    return this.service.update(id, dto);
  }
}
