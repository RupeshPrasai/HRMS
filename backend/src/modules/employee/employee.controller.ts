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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { EmployeeService } from './employee.service';
import { CreateQuickEmployeeDto } from './dto/create-quick-employee.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@ApiTags('Employees')
@Controller('employees')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Post()
  @ApiResponse({
    status: 201,
    description: 'Employee created successfully',
  })
  create(@Body() createEmployeeDto: CreateEmployeeDto) {
    return this.employeeService.create(createEmployeeDto);
  }

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List all employees',
  })
  findAll(
    @Query('companyId') companyId?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.employeeService.findAll(companyId, departmentId);
  }

  @Post('quick')
  quickCreate(@Body() dto: CreateQuickEmployeeDto) {
    return this.employeeService.quickCreate(dto);
  }

  @Get('next-id')
  async nextId() {
    return { employee_id: await this.employeeService.generateEmployeeId() };
  }

  @Post(':id/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  addDocument(@Param('id') id: string, @Body('document_type') type: string, @UploadedFile() file: any) {
    return this.employeeService.addDocument(id, type, file);
  }

  @Get(':id')
  @ApiResponse({
    status: 200,
    description: 'Get employee by ID',
  })
  findOne(@Param('id') id: string) {
    return this.employeeService.findOne(id);
  }

  @Get('email/:email')
  @ApiResponse({
    status: 200,
    description: 'Get employee by email',
  })
  findByEmail(@Param('email') email: string) {
    return this.employeeService.findByEmail(email);
  }

  @Patch(':id')
  @ApiResponse({
    status: 200,
    description: 'Employee updated successfully',
  })
  update(
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
  ) {
    return this.employeeService.update(id, updateEmployeeDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: 204,
    description: 'Employee deleted successfully',
  })
  remove(@Param('id') id: string) {
    return this.employeeService.remove(id);
  }

  @Get(':id/direct-reports')
  @ApiResponse({
    status: 200,
    description: 'Get employees reporting to this manager',
  })
  getDirectReports(@Param('id') id: string) {
    return this.employeeService.getEmployeesByManager(id);
  }

  @Get('department/:departmentId/headcount')
  @ApiResponse({
    status: 200,
    description: 'Get department headcount statistics',
  })
  getDepartmentHeadcount(@Param('departmentId') departmentId: string) {
    return this.employeeService.getDepartmentHeadcount(departmentId);
  }
}
