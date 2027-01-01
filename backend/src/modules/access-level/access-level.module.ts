import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { AccessLevelController } from './access-level.controller';
import { AccessLevelService } from './access-level.service';

@Module({
  imports: [PrismaModule],
  controllers: [AccessLevelController],
  exports: [AccessLevelService],
  providers: [AccessLevelService],
})
export class AccessLevelModule {}
