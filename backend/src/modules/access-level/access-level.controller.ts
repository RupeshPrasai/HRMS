import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, AnyUser, CurrentUser } from '@/common/auth/decorators';
import { ADMIN_ROLE } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/auth-user';
import { CreateAccessLevelDto, ImportLevelsDto, MembersDto, UpdateAccessLevelDto } from './access-level.dto';
import { AccessLevelService } from './access-level.service';

@ApiTags('Access Levels')
@ApiBearerAuth()
@Access('USER')
@Controller('access-levels')
export class AccessLevelController {
  constructor(private readonly levels: AccessLevelService) {}

  @Get()
  findAll() {
    return this.levels.findAll();
  }

  /** The signed-in person's field access on their own record; null for administrators. */
  @AnyUser()
  @Get('my-fields')
  async myFields(@CurrentUser() user: AuthUser) {
    if (user.roles.includes(ADMIN_ROLE) || !user.employee_id) return { access: null };
    return { access: await this.levels.fieldAccessFor(user.employee_id) };
  }

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateAccessLevelDto) {
    return this.levels.create(actor, dto);
  }

  @Post('import')
  import(@CurrentUser() actor: AuthUser, @Body() dto: ImportLevelsDto) {
    return this.levels.import(actor, dto.levels);
  }

  @Put(':id')
  update(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: UpdateAccessLevelDto) {
    return this.levels.update(actor, id, dto);
  }

  @Put(':id/members')
  setMembers(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: MembersDto) {
    return this.levels.setMembers(actor, id, dto.employee_ids);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.levels.remove(actor, id);
  }
}
