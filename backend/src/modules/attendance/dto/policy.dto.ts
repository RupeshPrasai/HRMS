import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

const WORK = ['OVERTIME', 'NORMAL'];

export class SavePolicyDto {
  @IsString() @IsNotEmpty() company_id: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'effective_from must be YYYY-MM-DD' }) effective_from: string;
  @IsIn(['DAILY_HOURS', 'BEYOND_SHIFT', 'NONE']) daily_basis: string;
  @IsInt() @Min(60) @Max(1440) daily_after_minutes: number;
  @IsOptional() @IsInt() @Min(60) @Max(10080) weekly_after_minutes?: number | null;
  @IsInt() @Min(0) @Max(6) week_starts_on: number;
  @IsInt() @Min(0) @Max(240) min_overtime_minutes: number;
  @IsInt() @Min(1) @Max(60) rounding_minutes: number;
  @IsIn(WORK) holiday_work: string;
  @IsIn(WORK) day_off_work: string;
  @IsInt() @Min(2) @Max(1440) stale_minutes: number;
  @IsInt() @Min(5) @Max(20160) offline_minutes: number;
  @IsInt() @Min(1) @Max(120) drift_minutes: number;
  @IsOptional() @IsInt() @Min(60) @Max(1440) max_shift_minutes?: number | null;
  @IsOptional() @IsInt() @Min(60) @Max(1440) min_rest_minutes?: number | null;
  @IsOptional() @IsInt() @Min(60) @Max(10080) max_week_minutes?: number | null;
  @IsOptional() @IsInt() @Min(1) @Max(31) max_consecutive_days?: number | null;
  @IsIn(['WARN', 'BLOCK']) limit_action: string;
}
