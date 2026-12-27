import {
  IsString,
  IsEmail,
  IsOptional,
  IsDateString,
  IsEnum,
  IsObject,
} from 'class-validator';

export enum EmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT',
  PROBATION = 'PROBATION',
  INTERN = 'INTERN',
}

export enum EmploymentStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  RESIGNED = 'RESIGNED',
  TERMINATED = 'TERMINATED',
}

export class CreateEmployeeDto {
  @IsOptional()
  @IsString()
  employee_id?: string;

  @IsOptional()
  @IsObject()
  details?: Record<string, unknown>;

  @IsString()
  first_name: string;

  @IsOptional()
  @IsString()
  middle_name?: string;

  @IsString()
  last_name: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsEmail()
  personal_email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  mobile?: string;

  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  nationality?: string;

  @IsOptional()
  @IsString()
  id_number?: string;

  @IsOptional()
  @IsString()
  id_type?: string;

  // Address
  @IsOptional()
  @IsString()
  current_address?: string;

  @IsOptional()
  @IsString()
  current_city?: string;

  @IsOptional()
  @IsString()
  current_state?: string;

  @IsOptional()
  @IsString()
  current_country?: string;

  @IsOptional()
  @IsString()
  current_postal?: string;

  @IsOptional()
  @IsString()
  permanent_address?: string;

  @IsOptional()
  @IsString()
  permanent_city?: string;

  @IsOptional()
  @IsString()
  permanent_state?: string;

  @IsOptional()
  @IsString()
  permanent_country?: string;

  @IsOptional()
  @IsString()
  permanent_postal?: string;

  // Employment Details
  @IsString()
  company_id: string;

  @IsOptional()
  @IsString()
  branch_id?: string;

  @IsString()
  department_id: string;

  @IsString()
  job_title: string;

  @IsOptional()
  @IsString()
  job_level?: string;

  @IsOptional()
  @IsString()
  reporting_to_id?: string;

  @IsDateString()
  joined_date: string;

  @IsEnum(EmploymentType)
  employment_type: EmploymentType;

  @IsOptional()
  @IsEnum(EmploymentStatus)
  employment_status?: EmploymentStatus;

  @IsOptional()
  @IsString()
  work_location?: string;

  @IsOptional()
  @IsString()
  office_phone?: string;

  @IsOptional()
  @IsString()
  office_email?: string;

  @IsOptional()
  @IsString()
  profile_photo_url?: string;
}
