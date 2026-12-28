import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DivisionService } from './division.service';
import { CreateDivisionDto, UpdateDivisionDto } from './dto';

@ApiTags('Divisions')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/divisions')
export class DivisionController {
  constructor(private readonly service: DivisionService) {}

  /** Optional ?companyId= returns the divisions owned by that company or any of its parent companies. */
  @Get()
  findAll(@Param('organizationId') organizationId: string, @Query('companyId') companyId?: string) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateDivisionDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDivisionDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
