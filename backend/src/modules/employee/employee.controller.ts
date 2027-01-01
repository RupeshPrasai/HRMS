import { ApiBearerAuth } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { EMPLOYEES_MENU } from '@/common/auth/menu-access';
import { ADMIN_ROLE } from '@/common/auth/permissions';
import {
  Controller,
  ForbiddenException,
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
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { EmployeeService } from './employee.service';
import { CreateQuickEmployeeDto } from './dto/create-quick-employee.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

/**
 * Changing or deleting an employee is for the superuser and for access levels that give Edit on
 * Employees, whatever module permissions a role has. Nobody else changes their own record: it holds their pay.
 */
function mayChange(user: AuthUser, id: string) {
  if (user.roles.includes(ADMIN_ROLE)) return;
  if (user.menus?.[EMPLOYEES_MENU] !== 'edit') throw new ForbiddenException('You do not have permission to edit or delete employees');
  if (user.employee_id === id) throw new ForbiddenException('Ask an administrator to change your own record');
}

@ApiTags('Employees')
@ApiBearerAuth()
@Access('EMPLOYEE')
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

  @Get(':id/documents/:documentId/file')
  async downloadDocument(@Param('id') id: string, @Param('documentId') documentId: string) {
    const file = await this.employeeService.documentFile(id, documentId);
    return new StreamableFile(file.data, { type: file.type, disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}` });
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
  async update(
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
    @CurrentUser() user: AuthUser,
  ) {
    // The person's own record: only the fields their access level sets to Edit.
    if (!user.roles.includes(ADMIN_ROLE) && user.employee_id === id) {
      return this.employeeService.update(id, await this.employeeService.selfEdit(id, updateEmployeeDto));
    }
    mayChange(user, id);
    return this.employeeService.update(id, updateEmployeeDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: 204,
    description: 'Employee deleted successfully',
  })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    mayChange(user, id);
    if (user.employee_id === id) throw new ForbiddenException('You cannot delete your own employee record');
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
