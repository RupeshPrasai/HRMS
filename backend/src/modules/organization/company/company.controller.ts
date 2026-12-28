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
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId/companies')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  @ApiResponse({
    status: 201,
    description: 'Company created successfully',
  })
  create(
    @Param('organizationId') organizationId: string,
    @Body() createCompanyDto: CreateCompanyDto,
  ) {
    return this.companyService.create(organizationId, createCompanyDto);
  }

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List all companies for organization',
  })
  findAll(@Param('organizationId') organizationId: string) {
    return this.companyService.findAll(organizationId);
  }

  @Get('hierarchy/parent-companies')
  @ApiResponse({
    status: 200,
    description: 'Get all parent companies (root level)',
  })
  getParentCompanies(@Param('organizationId') organizationId: string) {
    return this.companyService.getParentCompanies(organizationId);
  }

  @Get(':id/hierarchy')
  @ApiResponse({
    status: 200,
    description: 'Get company hierarchy tree',
  })
  getHierarchy(@Param('id') id: string) {
    return this.companyService.getHierarchy(id);
  }

  @Get(':id/children')
  @ApiResponse({
    status: 200,
    description: 'Get child companies',
  })
  getChildCompanies(@Param('id') id: string) {
    return this.companyService.getChildCompanies(id);
  }

  @Get(':id')
  @ApiResponse({
    status: 200,
    description: 'Get company by ID',
  })
  findOne(@Param('id') id: string) {
    return this.companyService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({
    status: 200,
    description: 'Company updated successfully',
  })
  update(
    @Param('id') id: string,
    @Body() updateCompanyDto: UpdateCompanyDto,
  ) {
    return this.companyService.update(id, updateCompanyDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: 204,
    description: 'Company deleted successfully',
  })
  remove(@Param('id') id: string) {
    return this.companyService.remove(id);
  }
}
