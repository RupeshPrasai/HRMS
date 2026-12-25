import { Module } from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { OrganizationController } from './organization.controller';
import { CompanyModule } from './company/company.module';
import { PrismaModule } from '@/common/database/prisma.module';

@Module({
  imports: [PrismaModule, CompanyModule],
  providers: [OrganizationService],
  controllers: [OrganizationController],
  exports: [OrganizationService],
})
export class OrganizationModule {}
