import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '@/common/database/prisma.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationModule } from '@/modules/organization/organization.module';
import { DepartmentModule } from '@/modules/department/department.module';
import { EmployeeModule } from '@/modules/employee/employee.module';
import { BusinessUnitModule } from '@/modules/business-unit/business-unit.module';
import { DivisionModule } from '@/modules/division/division.module';
import { FiscalYearModule } from '@/modules/fiscal-year/fiscal-year.module';
import { SkillModule } from '@/modules/skill/skill.module';
import { JobProfileModule } from '@/modules/job-profile/job-profile.module';
import { JobFamilyModule } from '@/modules/job-family/job-family.module';
import { LocationModule } from '@/modules/location/location.module';
// import { GradeModule } from '@/modules/grade/grade.module';
// import { JobModule } from '@/modules/job/job.module';
// import { PositionModule } from '@/modules/position/position.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    OrganizationModule,
    BusinessUnitModule,
    DivisionModule,
    DepartmentModule,
    LocationModule,
    FiscalYearModule,
    SkillModule,
    JobProfileModule,
    JobFamilyModule,
    EmployeeModule,
    // GradeModule,
    // JobModule,
    // PositionModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
