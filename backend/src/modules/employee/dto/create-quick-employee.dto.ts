import { IsDateString, IsEmail, IsIn, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

/** One-page form for a quick employee. Every field maps to an employee column or to `details`. */
export class CreateQuickEmployeeDto {
  @IsOptional() @IsString() @MaxLength(40) employee_id?: string;

  @IsString() @IsNotEmpty({ message: 'First name is required' }) @MaxLength(60) first_name: string;
  @IsOptional() @IsString() @MaxLength(60) middle_name?: string;
  @IsString() @IsNotEmpty({ message: 'Last name is required' }) @MaxLength(60) last_name: string;
  @IsOptional() @IsString() @MaxLength(60) preferred_name?: string;
  @IsOptional() @IsDateString() birth_date?: string;
  @IsOptional() @IsIn(['Male', 'Female', 'Other', 'Prefer not to say']) gender?: string;
  @IsOptional() @IsIn(['Single', 'Married', 'Divorced', 'Widowed']) marital_status?: string;

  @IsOptional() @IsString() @MaxLength(200) street1?: string;
  @IsOptional() @IsString() @MaxLength(200) street2?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MaxLength(80) province?: string;
  @IsOptional() @IsString() @MaxLength(20) postal_code?: string;
  @IsOptional() @IsString() @MaxLength(80) country?: string;

  @IsOptional() @IsString() @MaxLength(40) pay_schedule?: string;
  @IsOptional() @IsString() @MaxLength(40) pay_type?: string;
  @IsOptional() @IsString() @MaxLength(20) pay_rate?: string;
  @IsOptional() @IsString() @MaxLength(20) pay_period?: string;

  @IsOptional() @IsString() @MaxLength(40) work_phone?: string;
  @IsOptional() @IsString() @MaxLength(10) work_phone_ext?: string;
  @IsOptional() @IsString() @MaxLength(40) mobile_phone?: string;
  @IsOptional() @IsString() @MaxLength(40) home_phone?: string;
  @IsOptional() @IsEmail() work_email?: string;
  @IsOptional() @IsEmail() home_email?: string;

  @IsString() @IsNotEmpty({ message: 'Hire date is required' }) @IsDateString() hire_date: string;
  @IsOptional() @IsIn(['ACTIVE', 'ON_LEAVE', 'INACTIVE']) employment_status?: string;
  @IsString() @IsNotEmpty({ message: 'Job title is required' }) @MaxLength(120) job_title: string;
  @IsOptional() @IsString() reports_to_id?: string;
  @IsString() @IsNotEmpty({ message: 'Company is required' }) company_id: string;
  @IsString() @IsNotEmpty({ message: 'Department is required' }) department_id: string;
  @IsOptional() @IsString() division_id?: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;

  /** Fields added through "Customize Add Employee Form"; kept in `details`. */
  @IsOptional() @IsObject() extra?: Record<string, unknown>;

  @IsOptional() @IsIn(['yes']) hire_packet?: string;

  @IsIn(['allow', 'none']) access: string;
  @IsOptional() @IsIn(['Employee', 'Manager', 'HR', 'Payroll', 'Admin']) system_role?: string;
}
