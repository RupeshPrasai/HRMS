import { Controller, Get, Ip, Post, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '@/common/auth/decorators';
import { DevicePushService } from './device-push.service';

/**
 * The paths a ZKTeco device calls (observed on a K40 Pro, push version 2.4.0).
 * HRMS never sends the device a command, and keeps only attendance records.
 */
@ApiExcludeController()
@Public()
@Controller('iclock')
export class DevicePushController {
  constructor(private readonly service: DevicePushService) {}

  /**
   * No Date header and no TimeZone option: a K40 Pro sets its clock from them, and a
   * wrong value moves every punch. The device keeps the time set on it.
   */
  private reply(res: Response, text: string) {
    res.sendDate = false;
    res.type('text/plain').send(text);
  }

  @Get('cdata')
  async hello(@Query('SN') serial: string, @Ip() ip: string, @Res() res: Response) {
    const device = await this.service.authorise(serial, ip);
    await this.service.touch(device);
    // TransFlag asks for the attendance log only: no users, photos or fingerprints.
    // ATTLOGStamp=0 makes it send its whole log, so punches made while HRMS was unreachable arrive.
    this.reply(res, [`GET OPTION FROM: ${device.serial_number}`, 'ATTLOGStamp=0', 'OPERLOGStamp=9999', 'ErrorDelay=60',
      'Delay=30', 'TransTimes=00:00', 'TransInterval=1', 'TransFlag=1000000000', 'Realtime=1', 'Encrypt=0'].join('\n') + '\n');
  }

  @Post('cdata')
  async upload(@Query('SN') serial: string, @Query('table') table: string, @Ip() ip: string, @Req() req: Request, @Res() res: Response) {
    const device = await this.service.authorise(serial, ip);
    // Anything other than attendance is acknowledged and dropped.
    const count = table === 'ATTLOG' && typeof req.body === 'string' ? await this.service.receive(device, req.body) : 0;
    this.reply(res, `OK: ${count}`);
  }

  @Get('getrequest')
  async poll(@Query('SN') serial: string, @Ip() ip: string, @Res() res: Response) {
    await this.service.touch(await this.service.authorise(serial, ip));
    this.reply(res, 'OK');
  }

  @Post(['devicecmd', 'fdata'])
  async ignore(@Query('SN') serial: string, @Ip() ip: string, @Res() res: Response) {
    await this.service.authorise(serial, ip);
    this.reply(res, 'OK');
  }
}
