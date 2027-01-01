import { Body, Controller, Get, Headers, Ip, Post, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/auth/decorators';
import { ConnectorService } from './connector.service';
import { ConnectorSyncService } from './connector-sync.service';
import { ConnectorDeviceDto, SyncDto } from './dto/sync.dto';
import { HeartbeatDto, RegisterConnectorDto } from './dto';

function bearer(authorization: string | undefined) {
  const [type, credential] = (authorization ?? '').split(' ');
  if (type !== 'Bearer' || !credential) throw new UnauthorizedException('Connector is not authorised');
  return credential;
}

/**
 * Called by the Windows connector, not by people. No user login: the registration token
 * or the connector credential is the only proof. Served over HTTPS only in production.
 */
@ApiTags('Attendance connector (device side)')
@Public()
@Controller('connector')
export class ConnectorPublicController {
  constructor(
    private readonly service: ConnectorService,
    private readonly syncService: ConnectorSyncService,
  ) {}

  @Get('devices')
  devices(@Headers('authorization') authorization: string | undefined) {
    return this.syncService.devices(bearer(authorization));
  }

  @Post('devices')
  addDevice(@Headers('authorization') authorization: string | undefined, @Body() dto: ConnectorDeviceDto) {
    return this.syncService.addDevice(bearer(authorization), dto);
  }

  @Post('sync')
  sync(@Headers('authorization') authorization: string | undefined, @Body() dto: SyncDto) {
    return this.syncService.sync(bearer(authorization), dto);
  }

  @Post('register')
  register(@Body() dto: RegisterConnectorDto, @Ip() ip: string) {
    return this.service.register(dto, ip ?? null);
  }

  @Post('heartbeat')
  heartbeat(@Headers('authorization') authorization: string | undefined, @Body() dto: HeartbeatDto, @Ip() ip: string) {
    return this.service.heartbeat(bearer(authorization), dto, ip ?? null);
  }
}
