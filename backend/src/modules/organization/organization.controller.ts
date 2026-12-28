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
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

@ApiTags('Organizations')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @Post()
  @ApiResponse({
    status: 201,
    description: 'Organization created successfully',
  })
  create(@Body() createOrgDto: CreateOrganizationDto) {
    return this.organizationService.create(createOrgDto);
  }

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List all organizations',
  })
  findAll() {
    return this.organizationService.findAll();
  }

  @Get(':id')
  @ApiResponse({
    status: 200,
    description: 'Get organization by ID',
  })
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({
    status: 200,
    description: 'Organization updated successfully',
  })
  update(
    @Param('id') id: string,
    @Body() updateOrgDto: UpdateOrganizationDto,
  ) {
    return this.organizationService.update(id, updateOrgDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: 204,
    description: 'Organization deleted successfully',
  })
  remove(@Param('id') id: string) {
    return this.organizationService.remove(id);
  }
}
