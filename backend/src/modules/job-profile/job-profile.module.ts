import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { JobProfileController } from './job-profile.controller';
import { JobProfileService } from './job-profile.service';

@Module({
  imports: [PrismaModule],
  controllers: [JobProfileController],
  providers: [JobProfileService],
})
export class JobProfileModule {}
