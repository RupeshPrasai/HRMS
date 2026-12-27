import { Module } from '@nestjs/common';
import { PrismaModule } from '@/common/database/prisma.module';
import { JobFamilyController } from './job-family.controller';
import { JobFamilyService } from './job-family.service';

@Module({
  imports: [PrismaModule],
  controllers: [JobFamilyController],
  providers: [JobFamilyService],
})
export class JobFamilyModule {}
