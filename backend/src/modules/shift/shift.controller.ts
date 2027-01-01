import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { BreakPolicyService } from './break-policy.service';
import { AssignmentService } from './assignment.service';
import { AssignmentDto, BreakPolicyDto, RotationDto, ScheduleDaysDto, ShiftStatusDto, ShiftTemplateDto } from './dto';
import { ScheduleService } from './schedule.service';
import { ShiftTemplateService } from './shift-template.service';

@ApiTags('Break policies')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/break-policies')
export class BreakPolicyController {
  constructor(private readonly service: BreakPolicyService) {}

  @Get()
  list(@Query('companyId') companyId: string) {
    return this.service.list(companyId);
  }

  @Post()
  create(@Body() dto: BreakPolicyDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: BreakPolicyDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}

@ApiTags('Shift templates')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/shift-templates')
export class ShiftTemplateController {
  constructor(private readonly service: ShiftTemplateService) {}

  @Get()
  list(@Query('companyId') companyId: string) {
    return this.service.list(companyId);
  }

  @Post('check')
  @HttpCode(200)
  check(@Body() dto: ShiftTemplateDto) {
    return this.service.check(dto);
  }

  @Post()
  create(@Body() dto: ShiftTemplateDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: ShiftTemplateDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/status')
  setActive(@Param('id') id: string, @Body() dto: ShiftStatusDto) {
    return this.service.setActive(id, dto.is_active);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}

@ApiTags('Shift rotations')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/rotations')
export class RotationController {
  constructor(private readonly service: AssignmentService) {}

  @Get()
  list(@Query('companyId') companyId: string) {
    return this.service.rotations(companyId);
  }

  @Post()
  create(@Body() dto: RotationDto) {
    return this.service.createRotation(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: RotationDto) {
    return this.service.updateRotation(id, dto);
  }

  @Patch(':id/status')
  setActive(@Param('id') id: string, @Body() dto: ShiftStatusDto) {
    return this.service.setRotationActive(id, dto.is_active);
  }
}

@ApiTags('Shift assignments')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance')
export class AssignmentController {
  constructor(
    private readonly service: AssignmentService,
    private readonly schedule: ScheduleService,
  ) {}

  @Get('shift-assignments')
  list(@Query('companyId') companyId: string) {
    return this.service.list(companyId);
  }

  @Get('shift-assignments/targets')
  targets(@Query('companyId') companyId: string) {
    return this.service.targets(companyId);
  }

  @Post('shift-assignments')
  create(@Body() dto: AssignmentDto) {
    return this.service.create(dto);
  }

  @Patch('shift-assignments/:id')
  update(@Param('id') id: string, @Body() dto: AssignmentDto) {
    return this.service.update(id, dto);
  }

  @Delete('shift-assignments/:id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post('schedule/days')
  setDays(@Body() dto: ScheduleDaysDto) {
    return this.schedule.setDays(dto);
  }

  @Get('schedule')
  view(@Query('companyId') companyId: string, @Query('from') from: string, @Query('days') days: string) {
    return this.schedule.view(companyId, from, Number(days));
  }
}
