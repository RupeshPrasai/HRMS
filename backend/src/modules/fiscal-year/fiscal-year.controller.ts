import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FiscalYearService } from './fiscal-year.service';
import { CreateFiscalYearDto, UpdateFiscalYearDto } from './dto/fiscal-year.dto';

@ApiTags('Fiscal Years')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/fiscal-years')
export class FiscalYearController {
  constructor(private readonly service: FiscalYearService) {}

  @Get()
  findAll(@Param('organizationId') organizationId: string) {
    return this.service.findAll(organizationId);
  }

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateFiscalYearDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch(':id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFiscalYearDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete(':id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }
}
