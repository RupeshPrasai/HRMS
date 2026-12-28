import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { EmployeeDraftService } from './employee-draft.service';
import { SaveDraftDto } from './dto/employee-draft.dto';

@ApiTags('Employee Drafts')
@ApiBearerAuth()
@Access('EMPLOYEE')
@Controller('employee-drafts')
export class EmployeeDraftController {
  constructor(private readonly service: EmployeeDraftService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: SaveDraftDto) {
    return this.service.create(dto.data);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: SaveDraftDto) {
    return this.service.update(id, dto.data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
