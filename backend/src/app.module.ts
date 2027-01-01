import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtAuthGuard } from '@/common/auth/jwt-auth.guard';
import { BootstrapService } from '@/common/auth/bootstrap.service';
import { AuditFlushInterceptor, PrismaExceptionFilter } from '@/common/http';
import { UserModule } from '@/modules/user/user.module';
import { AccessLevelModule } from '@/modules/access-level/access-level.module';
import { AuditModule } from '@/modules/audit/audit.module';
import { PrismaModule } from '@/common/database/prisma.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationModule } from '@/modules/organization/organization.module';
import { DepartmentModule } from '@/modules/department/department.module';
import { EmployeeModule } from '@/modules/employee/employee.module';
import { DirectoryModule } from '@/modules/directory/directory.module';
import { BusinessUnitModule } from '@/modules/business-unit/business-unit.module';
import { DivisionModule } from '@/modules/division/division.module';
import { FiscalYearModule } from '@/modules/fiscal-year/fiscal-year.module';
import { HolidayModule } from '@/modules/holiday/holiday.module';
import { AddEmployeeFormModule } from '@/modules/add-employee-form/add-employee-form.module';
import { EmployeeDraftModule } from '@/modules/employee-draft/employee-draft.module';
import { SkillModule } from '@/modules/skill/skill.module';
import { JobProfileModule } from '@/modules/job-profile/job-profile.module';
import { JobFamilyModule } from '@/modules/job-family/job-family.module';
import { LocationModule } from '@/modules/location/location.module';
import { LoginPageModule } from '@/modules/login-page/login-page.module';
import { AttendanceModule } from '@/modules/attendance/attendance.module';
import { ShiftModule } from './modules/shift/shift.module';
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
    UserModule,
    AuditModule,
    OrganizationModule,
    BusinessUnitModule,
    DivisionModule,
    DepartmentModule,
    LocationModule,
    LoginPageModule,
    FiscalYearModule,
    HolidayModule,
    AddEmployeeFormModule,
    EmployeeDraftModule,
    SkillModule,
    JobProfileModule,
    JobFamilyModule,
    EmployeeModule,
    DirectoryModule,
    AccessLevelModule,
    AttendanceModule,
    ShiftModule,
    // GradeModule,
    // JobModule,
    // PositionModule,
  ],
  controllers: [],
  providers: [
    BootstrapService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditFlushInterceptor },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
