import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class JobProfileSkillDto {
  @IsString()
  @IsNotEmpty()
  skill_id: string;

  @IsInt()
  @Min(1)
  @Max(5)
  required_level: number;

  @IsOptional()
  @IsBoolean()
  is_mandatory?: boolean;
}

export class JobProfileCompetencyDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(40) level?: string;
  @IsOptional() @IsBoolean() required?: boolean;
}

export class CreateJobProfileDto {
  @IsString()
  @IsNotEmpty({ message: 'Job profile code is required' })
  @MaxLength(40)
  profile_code: string;

  @IsString()
  @IsNotEmpty({ message: 'Job title is required' })
  @MaxLength(120)
  title: string;

  @IsOptional() @IsString() @MaxLength(80) job_family?: string;
  @IsOptional() @IsString() @MaxLength(80) job_level?: string;

  @IsOptional()
  @IsString() @MaxLength(80)
  employment_type?: string;

  @IsString()
  @IsNotEmpty({ message: 'Summary is required' })
  @MaxLength(1000)
  summary: string;

  @IsOptional() @IsString() @MaxLength(4000) responsibilities?: string;
  @IsOptional() @IsString() @MaxLength(4000) qualifications?: string;

  @IsOptional() @IsInt() @Min(0) @Max(60) min_experience?: number;
  @IsOptional() @IsInt() @Min(0) @Max(60) max_experience?: number;

  @IsOptional() @IsString() @MaxLength(120) reports_to?: string;

  @IsOptional()
  @IsIn(['Active', 'Inactive', 'Draft'])
  status?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;

  @IsOptional() @IsString() @MaxLength(1000) job_purpose?: string;
  @IsOptional() @IsString() @MaxLength(80) job_category?: string;
  @IsOptional() @IsString() @MaxLength(2000) decision_authority?: string;
  @IsOptional() @IsBoolean() has_direct_reports?: boolean;
  @IsOptional() @IsString() @MaxLength(2000) kpis?: string;
  @IsOptional() @IsString() @MaxLength(80) min_education?: string;
  @IsOptional() @IsString() @MaxLength(200) field_of_study?: string;
  @IsOptional() @IsString() @MaxLength(400) certifications?: string;
  @IsOptional() @IsString() @MaxLength(80) job_grade?: string;
  @IsOptional() @IsString() @MaxLength(80) career_track?: string;
  @IsOptional() @IsNumber() @Min(0) salary_min?: number;
  @IsOptional() @IsNumber() @Min(0) salary_max?: number;
  @IsOptional() @IsString() @MaxLength(120) previous_profile?: string;
  @IsOptional() @IsString() @MaxLength(120) next_profile?: string;
  @IsOptional() @IsBoolean() allow_inheritance?: boolean;
  @IsOptional() @IsBoolean() require_approval?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => JobProfileCompetencyDto)
  competencies?: JobProfileCompetencyDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) business_units?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) locations?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => JobProfileSkillDto)
  skills?: JobProfileSkillDto[];
}

export class UpdateJobProfileDto extends CreateJobProfileDto {}
