import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { ConnectorService } from './connector.service';
import { ConnectorReleasesService } from './connector-releases.service';
import { CreateConnectorTokenDto } from './dto';

@ApiTags('Attendance connectors')
@ApiBearerAuth()
@Access('ATTENDANCE')
@Controller('attendance/connectors')
export class ConnectorAdminController {
  constructor(
    private readonly service: ConnectorService,
    private readonly releases: ConnectorReleasesService,
  ) {}

  @Get('releases')
  listReleases() {
    return this.releases.list();
  }

  @Get('releases/:version/download')
  download(@Param('version') version: string) {
    return this.releases.download(version);
  }

  @Post('tokens')
  createToken(@Body() dto: CreateConnectorTokenDto, @CurrentUser() user: AuthUser) {
    return this.service.createToken(dto, user?.id ?? null);
  }

  @Get()
  findAll(@Query('companyId') companyId?: string) {
    return this.service.findAll(companyId);
  }

  @Post(':id/revoke')
  revoke(@Param('id') id: string) {
    return this.service.revoke(id);
  }
}
