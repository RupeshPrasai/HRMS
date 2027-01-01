import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { LoginPageController } from './login-page.controller';
import { LoginPageService } from './login-page.service';

@Module({
  imports: [PrismaModule],
  controllers: [LoginPageController],
  providers: [LoginPageService],
})
export class LoginPageModule {}
