import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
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
  setMembers(@Param('id') id: string, @Body() dto: MembersDto) {
    return this.levels.setMembers(id, dto.employee_ids);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.levels.remove(actor, id);
  }
}
