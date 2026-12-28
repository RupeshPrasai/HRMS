import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { AddEmployeeFormService } from './add-employee-form.service';
import { CreateCategoryDto, CreateFieldDto, CreateSubcategoryDto, SelectionDto } from './dto/add-employee-form.dto';

@ApiTags('Add Employee Form')
@ApiBearerAuth()
@Access('EMPLOYEE')
@Controller('add-employee-form')
export class AddEmployeeFormController {
  constructor(private readonly service: AddEmployeeFormService) {}

  @Get('catalog')
  catalog() {
    return this.service.catalog();
  }

  @Put('selection')
  saveSelection(@Body() dto: SelectionDto) {
    return this.service.saveSelection(dto.keys);
  }

  @Post('categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.service.createCategory(dto);
  }

  @Delete('categories/:id')
  removeCategory(@Param('id') id: string) {
    return this.service.removeCategory(id);
  }

  @Post('subcategories')
  createSubcategory(@Body() dto: CreateSubcategoryDto) {
    return this.service.createSubcategory(dto);
  }

  @Delete('subcategories/:id')
  removeSubcategory(@Param('id') id: string) {
    return this.service.removeSubcategory(id);
  }

  @Post('fields')
  createField(@Body() dto: CreateFieldDto) {
    return this.service.createField(dto);
  }

  @Delete('fields/:id')
  removeField(@Param('id') id: string) {
    return this.service.removeField(id);
  }
}
