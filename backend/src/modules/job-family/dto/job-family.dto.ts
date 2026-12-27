import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateJobFamilyDto {
  @IsString()
  @IsNotEmpty({ message: 'Job Family code is required' })
  @MaxLength(40)
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'Job Family name is required' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  job_family_type?: string;

  @IsOptional()
  @IsString()
  parent_job_family_id?: string;

  @IsOptional()
  @IsString()
  business_unit_id?: string;

  @IsOptional()
  @IsString()
  division_id?: string;

  @IsOptional()
  @IsString()
  department_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  job_level_range?: string;

  @IsOptional()
  @IsString()
  job_family_owner_id?: string;

  @IsOptional()
  @IsString()
  hr_business_partner_id?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;

  @IsOptional()
  @IsString()
  company_id?: string;
}

export class UpdateJobFamilyDto extends CreateJobFamilyDto {}
