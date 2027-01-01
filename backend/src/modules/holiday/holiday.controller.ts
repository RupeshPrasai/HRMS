import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { HolidayService } from './holiday.service';
import { CopyHolidaysDto, CreateHolidayDto, UpdateHolidayDto } from './dto/holiday.dto';

@ApiTags('Holidays')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/holidays')
export class HolidayController {
  constructor(private readonly service: HolidayService) {}

  @Get()
  findAll(@Param('organizationId') organizationId: string, @Query('year') year: string) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1900 || y > 2999) {
      throw new BadRequestException('year must be a valid 4-digit year');
    }
    return this.service.findAll(organizationId, y);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateHolidayDto) {
    return this.service.create(organizationId, dto);
  }

  @Post('copy')
  copyYear(@Param('organizationId') organizationId: string, @Body() dto: CopyHolidaysDto) {
    return this.service.copyYear(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateHolidayDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
