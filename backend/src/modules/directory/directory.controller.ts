import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AnyUser, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { DirectoryService } from './directory.service';
import { DirectoryConfigDto } from './directory.dto';

// Reading is open to any signed-in user and limited by the configuration itself.
// The controller names no module, so saving is for the superuser only.
@ApiTags('Company Directory')
@ApiBearerAuth()
@Controller('directory')
export class DirectoryController {
  constructor(private readonly service: DirectoryService) {}

  @AnyUser()
  @Get('settings')
  settings(@CurrentUser() user: AuthUser) {
    return this.service.settings(user);
  }

  @Put('settings')
  save(@Body() dto: DirectoryConfigDto) {
    return this.service.save(dto);
  }

  @AnyUser()
  @Get('people')
  people(@CurrentUser() user: AuthUser) {
    return this.service.people(user);
  }

  @AnyUser()
  @Get('org-chart')
  orgChart(@CurrentUser() user: AuthUser) {
    return this.service.orgChart(user);
  }
}
