import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BusinessUnitService } from './business-unit.service';
import { CreateBusinessUnitDto, UpdateBusinessUnitDto } from './dto';

@ApiTags('Business Units')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/business-units')
export class BusinessUnitController {
  constructor(private readonly service: BusinessUnitService) {}

  /** Optional ?companyId= returns only the units applicable to that company. */
  @Get()
  findAll(
    @Param('organizationId') organizationId: string,
    @Query('companyId') companyId?: string,
  ) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateBusinessUnitDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBusinessUnitDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
