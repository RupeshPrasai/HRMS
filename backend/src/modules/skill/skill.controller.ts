import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkillService } from './skill.service';
import { CreateSkillDto, UpdateSkillDto } from './dto/skill.dto';

@ApiTags('Skills')
@ApiBearerAuth()
@Access('JOB')
@Controller('organizations/:organizationId/skills')
export class SkillController {
  constructor(private readonly service: SkillService) {}

  @Get()
  findAll(@Param('organizationId') organizationId: string, @Query('companyId') companyId?: string) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateSkillDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(@Param('organizationId') organizationId: string, @Param('id') id: string, @Body() dto: UpdateSkillDto) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
