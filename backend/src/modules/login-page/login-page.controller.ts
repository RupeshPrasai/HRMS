import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/auth/decorators';
import { LoginPageService } from './login-page.service';
import { LoginPageDto } from './login-page.dto';

// Reading is public because it is shown before sign-in.
// The controller names no module, so saving is for the superuser only.
@ApiTags('Login Page')
@Controller('login-page')
export class LoginPageController {
  constructor(private readonly service: LoginPageService) {}

  @Public()
  @Get()
  show() {
    return this.service.show();
  }

  @ApiBearerAuth()
  @Put()
  save(@Body() dto: LoginPageDto) {
    return this.service.save(dto);
  }
}
