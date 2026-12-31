import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import { AddHolidaysDto, HolidayDto } from './dto';
import { HolidayService } from './holiday.service';

@ApiTags('Holidays')
@ApiBearerAuth()
@Access('HOLIDAYS')
@Controller('holidays')
export class HolidayController {
  constructor(private readonly service: HolidayService) {}

  @Get()
  list(@Query('companyId') companyId: string, @Query('year') year: string) {
    return this.service.list(companyId, Number(year));
  }

  @Post()
  add(@Body() dto: AddHolidaysDto, @CurrentUser() user: { id: string }) {
    return this.service.add(dto, user?.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: HolidayDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
