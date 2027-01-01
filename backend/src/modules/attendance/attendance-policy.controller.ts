import { Body, Controller, Delete, Get, Param, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { SavePolicyDto } from './dto/policy.dto';
import { AttendancePolicyService } from './policy.service';

@ApiTags('Attendance policy')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/policy')
export class AttendancePolicyController {
  constructor(private readonly service: AttendancePolicyService) {}

  @Get()
  list(@Query('companyId') companyId: string) {
    return this.service.list(companyId);
  }

  @Put()
  save(@Body() dto: SavePolicyDto, @CurrentUser() user: AuthUser) {
    return this.service.save(dto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Query('companyId') companyId: string) {
    return this.service.remove(id, companyId);
  }
}
