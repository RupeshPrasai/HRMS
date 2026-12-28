import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JobFamilyService } from './job-family.service';
import { CreateJobFamilyDto, UpdateJobFamilyDto } from './dto/job-family.dto';

@ApiTags('Job Families')
@ApiBearerAuth()
@Access('JOB')
@Controller('organizations/:organizationId/job-families')
export class JobFamilyController {
  constructor(private readonly service: JobFamilyService) {}

  @Get()
  findAll(@Param('organizationId') organizationId: string, @Query('companyId') companyId?: string) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateJobFamilyDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateJobFamilyDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
