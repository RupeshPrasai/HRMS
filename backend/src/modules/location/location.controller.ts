import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { LocationService } from './location.service';
import { CreateLocationDto, UpdateLocationDto } from './dto';

@Controller('locations')
export class LocationController {
  constructor(private readonly service: LocationService) {}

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
  async create(@Body() dto: CreateLocationDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
