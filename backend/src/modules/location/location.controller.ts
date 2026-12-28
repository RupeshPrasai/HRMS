import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LocationService } from './location.service';
import { CreateLocationDto, UpdateLocationDto } from './dto';

@ApiTags('Locations')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/locations')
export class LocationController {
  constructor(private readonly service: LocationService) {}

  /** Optional ?companyId= returns the locations owned by that company or any of its parent companies. */
  @Get()
  findAll(@Param('organizationId') organizationId: string, @Query('companyId') companyId?: string) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateLocationDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
