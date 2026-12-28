import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JobProfileService } from './job-profile.service';
import { CreateJobProfileDto, UpdateJobProfileDto } from './dto/job-profile.dto';

@ApiTags('Job Profiles')
@ApiBearerAuth()
@Access('JOB')
@Controller('organizations/:organizationId/job-profiles')
export class JobProfileController {
  constructor(private readonly service: JobProfileService) {}

  @Get()
  findAll(@Param('organizationId') organizationId: string) {
    return this.service.findAll(organizationId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateJobProfileDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(@Param('organizationId') organizationId: string, @Param('id') id: string, @Body() dto: UpdateJobProfileDto) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
