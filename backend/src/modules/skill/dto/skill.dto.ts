import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProficiencyLevelDto {
  @IsInt()
  @Min(1)
  level: number;

  @IsString()
  @IsNotEmpty({ message: 'Proficiency level name is required' })
  @MaxLength(60)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}

export class CreateSkillDto {
  @IsOptional() @IsString() company_id?: string;

  @IsString()
  @IsNotEmpty({ message: 'Skill code is required' })
  @MaxLength(40)
  skill_code: string;

  @IsString()
  @IsNotEmpty({ message: 'Skill name is required' })
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Skill type is required' })
  @MaxLength(80)
  skill_type: string;

  @IsString()
  @IsNotEmpty({ message: 'Skill category is required' })
  @MaxLength(80)
  category: string;

  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  @MaxLength(1000)
  description: string;

  @IsOptional() @IsString() @MaxLength(300) keywords?: string;
  @IsOptional() @IsString() @MaxLength(80) skill_family?: string;
  @IsOptional() @IsString() @MaxLength(80) subcategory?: string;
  @IsOptional() @IsString() related_skill_id?: string;
  @IsOptional() @IsString() @MaxLength(80) skill_owner?: string;

  @IsInt()
  @Min(3)
  @Max(5)
  proficiency_scale: number;

  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => ProficiencyLevelDto)
  proficiency_levels: ProficiencyLevelDto[];

  @IsOptional() @IsBoolean() is_mandatory?: boolean;
  @IsOptional() @IsBoolean() required_for_recruitment?: boolean;
  @IsOptional() @IsBoolean() certification_required?: boolean;
  @IsOptional() @IsBoolean() periodic_reassessment?: boolean;

  @IsOptional() @IsString() @MaxLength(80) assessment_method?: string;
  @IsOptional() @IsString() @MaxLength(80) review_frequency?: string;

  @IsOptional()
  @IsIn(['Active', 'Inactive', 'Draft'])
  status?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional() @IsBoolean() is_critical?: boolean;
}

export class UpdateSkillDto extends CreateSkillDto {}
