import { ApiBearerAuth } from '@nestjs/swagger';
import { Access } from '@/common/auth/decorators';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrgDepartmentService } from './org-department.service';
import { OrgCreateDepartmentDto, OrgUpdateDepartmentDto } from './dto/org-department.dto';

@ApiTags('Departments')
@ApiBearerAuth()
@Access('ORGANIZATION')
@Controller('organizations/:organizationId')
export class OrgDepartmentController {
  constructor(private readonly service: OrgDepartmentService) {}

  /** Optional ?companyId= returns the departments owned by that company or any of its parent companies. */
  @Get('departments')
  findAll(@Param('organizationId') organizationId: string, @Query('companyId') companyId?: string) {
    return this.service.findAll(organizationId, companyId);
  }

  @Post('departments')
  create(@Param('organizationId') organizationId: string, @Body() dto: OrgCreateDepartmentDto) {
    return this.service.create(organizationId, dto);
  }

  @Patch('departments/:id')
  update(
    @Param('organizationId') organizationId: string,
    @Param('id') id: string,
    @Body() dto: OrgUpdateDepartmentDto,
  ) {
    return this.service.update(organizationId, id, dto);
  }

  @Delete('departments/:id')
  remove(@Param('organizationId') organizationId: string, @Param('id') id: string) {
    return this.service.remove(organizationId, id);
  }

  /** Read-only lookup for the Cost Center dropdown. */
  @Get('cost-centers')
  costCenters(@Param('organizationId') organizationId: string) {
    return this.service.costCenters(organizationId);
  }
}
