import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_MINUTES = 24 * 60;

export class BreakRuleDto {
  /** Given for a break that already exists, so shifts that use it stay linked. */
  @IsOptional() @IsString() id?: string;

  @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @IsBoolean() paid: boolean;
  @IsBoolean() mandatory: boolean;

  @IsInt() @Min(0) @Max(DAY_MINUTES) after_from_minutes: number;
  @IsInt() @Min(0) @Max(DAY_MINUTES) after_to_minutes: number;
  @IsInt() @Min(1) @Max(480) min_minutes: number;
  @IsInt() @Min(1) @Max(480) max_minutes: number;

  @IsOptional() @IsInt() @Min(1) @Max(DAY_MINUTES) required_after_minutes?: number | null;
  @IsOptional() @IsBoolean() auto_deduct?: boolean;
}

export class BreakPolicyDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @IsOptional() @IsBoolean() is_active?: boolean;

  @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => BreakRuleDto)
  rules: BreakRuleDto[];
}

export class TemplateBreakDto {
  @IsString() @IsNotEmpty() rule_id: string;
  @IsInt() @Min(0) @Max(DAY_MINUTES) after_minutes: number;
  @IsInt() @Min(1) @Max(480) length_minutes: number;
}

export class ShiftTemplateDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @IsIn(['FIXED', 'SPLIT', 'FLEXIBLE']) type: 'FIXED' | 'SPLIT' | 'FLEXIBLE';

  @Matches(TIME, { message: 'start_time must be HH:MM' }) start_time: string;
  @Matches(TIME, { message: 'end_time must be HH:MM' }) end_time: string;
  @IsOptional() @Matches(TIME, { message: 'second_start_time must be HH:MM' }) second_start_time?: string | null;
  @IsOptional() @Matches(TIME, { message: 'second_end_time must be HH:MM' }) second_end_time?: string | null;
  @IsOptional() @IsInt() @Min(1) @Max(DAY_MINUTES) min_work_minutes?: number | null;

  @IsOptional() @IsString() break_policy_id?: string | null;

  @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => TemplateBreakDto)
  breaks: TemplateBreakDto[];

  @IsOptional() @IsInt() @Min(0) @Max(240) early_start_minutes?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(240) late_after_minutes?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(240) left_early_minutes?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(240) stayed_late_minutes?: number | null;
  @IsOptional() @IsBoolean() is_active?: boolean;
  @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/) color?: string | null;
}

export class ShiftStatusDto {
  @IsBoolean() is_active: boolean;
}

/** One person's day set by hand: a shift, or a day off (no template). */
export class ScheduleCellDto {
  @IsString() @IsNotEmpty() employee_id: string;
  @IsString() @IsNotEmpty() date: string;
  /** In any order; empty = day off. */
  @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) template_ids: string[];
}

export class ScheduleDaysDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsArray() @ArrayMaxSize(1000) @ValidateNested({ each: true }) @Type(() => ScheduleCellDto) cells: ScheduleCellDto[];
}

export class RotationDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  /** A shift template id for each day of the cycle, or "" for a day off. */
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(42) @IsString({ each: true }) days: string[];
  @IsOptional() @IsBoolean() is_active?: boolean;
}

export class AssignmentDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsIn(['COMPANY', 'LOCATION', 'DEPARTMENT', 'EMPLOYEE']) target_type: 'COMPANY' | 'LOCATION' | 'DEPARTMENT' | 'EMPLOYEE';
  @IsOptional() @IsString() target_id?: string | null;
  /** An extra shift worked as well as the main one; only read when the assignment is created. */
  @IsOptional() @IsBoolean() extra?: boolean;
  @IsOptional() @IsString() template_id?: string | null;
  @IsOptional() @IsString() rotation_id?: string | null;
  @IsOptional() @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true }) weekdays?: number[];
  @IsOptional() @IsInt() @Min(1) @Max(42) anchor_day?: number;
  @IsOptional() @IsBoolean() works_on_holidays?: boolean;
  @IsString() @IsNotEmpty() start_date: string;
  @IsOptional() @IsString() end_date?: string | null;
}
