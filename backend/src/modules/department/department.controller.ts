import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { DepartmentService } from './department.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@ApiTags('Departments')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('departments')
export class DepartmentController {
  constructor(private readonly departmentService: DepartmentService) {}

  @Post()
  @ApiResponse({
    status: 201,
    description: 'Department created successfully',
  })
  create(@Body() createDepartmentDto: CreateDepartmentDto) {
    return this.departmentService.create(createDepartmentDto);
  }

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List all departments',
  })
  findAll(
    @Query('companyId') companyId?: string,
    @Query('branchId') branchId?: string,
  ) {
    return this.departmentService.findAll(companyId, branchId);
  }

  @Get(':id')
  @ApiResponse({
    status: 200,
    description: 'Get department by ID',
  })
  findOne(@Param('id') id: string) {
    return this.departmentService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({
    status: 200,
    description: 'Department updated successfully',
  })
  update(
    @Param('id') id: string,
    @Body() updateDepartmentDto: UpdateDepartmentDto,
  ) {
    return this.departmentService.update(id, updateDepartmentDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: 204,
    description: 'Department deleted successfully',
  })
  remove(@Param('id') id: string) {
    return this.departmentService.remove(id);
  }

  @Get('company/:companyId/hierarchy')
  @ApiResponse({
    status: 200,
    description: 'Get department hierarchy for a company',
  })
  getDepartmentHierarchy(@Param('companyId') companyId: string) {
    return this.departmentService.getDepartmentHierarchy(companyId);
  }

  @Get(':id/stats')
  @ApiResponse({
    status: 200,
    description: 'Get department statistics',
  })
  getDepartmentStats(@Param('id') id: string) {
    return this.departmentService.getDepartmentStats(id);
  }
}
