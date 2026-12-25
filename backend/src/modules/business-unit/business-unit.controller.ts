import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { BusinessUnitService } from './business-unit.service';
import { CreateBusinessUnitDto, UpdateBusinessUnitDto } from './dto';

@Controller('business-units')
export class BusinessUnitController {
  constructor(private readonly service: BusinessUnitService) {}

  @Get()
  async findAll(
    @Query('companyId') companyId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findAll({ companyId, status });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  async create(@Body() dto: CreateBusinessUnitDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateBusinessUnitDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
