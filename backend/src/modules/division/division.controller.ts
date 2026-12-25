import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { DivisionService } from './division.service';
import { CreateDivisionDto, UpdateDivisionDto } from './dto';

@Controller('divisions')
export class DivisionController {
  constructor(private readonly service: DivisionService) {}

  @Get()
  async findAll(
    @Query('companyId') companyId?: string,
    @Query('businessUnitId') businessUnitId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findAll({ companyId, businessUnitId, status });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  async create(@Body() dto: CreateDivisionDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateDivisionDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
