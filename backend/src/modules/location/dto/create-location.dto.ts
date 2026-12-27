import { IsIn, IsNumber, IsOptional, IsString, Max, Min, MaxLength, MinLength } from 'class-validator';

export const LOCATION_TYPES = [
  'HEAD_OFFICE',
  'BRANCH',
  'FACTORY',
  'PROJECT_OFFICE',
  'WAREHOUSE',
  'REMOTE',
  'CLIENT_SITE',
] as const;
export const WEEK_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export class CreateLocationDto {
  @IsString() @MinLength(1) @MaxLength(50)
  code: string;

  @IsString() @MinLength(1) @MaxLength(150)
  name: string;

  @IsOptional() @IsString() description?: string | null;

  /** Legal entity (company) the location belongs to. */
  @IsString() company_id: string;

  @IsOptional() @IsString() location_group?: string | null;
  @IsOptional() @IsString() geo_zone?: string | null;

  @IsIn(LOCATION_TYPES) location_type: (typeof LOCATION_TYPES)[number];
  @IsOptional() @IsString() location_manager_id?: string | null;

  @IsString() @MinLength(1) time_zone: string;

  @IsOptional() @IsNumber() @Min(0) @Max(168) weekly_hours?: number | null;

  /** e.g. ["SUN","MON"] */
  @IsOptional() working_days?: string[] | null;

  @IsString() @MinLength(1) country: string;
  @IsString() @MinLength(1) street_address: string;
  @IsOptional() @IsString() address_line2?: string | null;
  @IsOptional() @IsString() state?: string | null;
  @IsOptional() @IsString() district?: string | null;
  @IsOptional() @IsString() city?: string | null;
  @IsOptional() @IsString() ward_number?: string | null;
  @IsOptional() @IsString() postal_code?: string | null;

  @IsOptional() @IsString() email?: string | null;
  @IsOptional() @IsString() phone?: string | null;

  @IsString() effective_start: string;
  @IsOptional() @IsString() effective_end?: string | null;

  @IsIn(['ACTIVE', 'INACTIVE']) status: 'ACTIVE' | 'INACTIVE';

  @IsOptional() @IsString() notes?: string | null;
}
