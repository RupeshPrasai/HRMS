import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '@/common/database/prisma.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationModule } from '@/modules/organization/organization.module';
import { DepartmentModule } from '@/modules/department/department.module';
import { EmployeeModule } from '@/modules/employee/employee.module';
import { BusinessUnitModule } from '@/modules/business-unit/business-unit.module';
import { DivisionModule } from '@/modules/division/division.module';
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
    EmployeeModule,
    // GradeModule,
    // JobModule,
    // PositionModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
