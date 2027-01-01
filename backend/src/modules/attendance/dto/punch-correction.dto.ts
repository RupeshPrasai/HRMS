import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';

export const PUNCH_ROLES = ['CHECK_IN', 'BREAK_OUT', 'BREAK_IN', 'CHECK_OUT'] as const;
export type PunchRole = (typeof PUNCH_ROLES)[number];

export class AddPunchDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() employee_id: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' }) date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'time must be HH:MM' }) time: string;
  @IsString() @IsNotEmpty({ message: 'Give a reason.' }) @MaxLength(200) reason: string;
  /** What the punch is; empty = read it from the time. */
  @IsOptional() @IsIn(PUNCH_ROLES) role?: PunchRole | null;
  /** The shift whose row it was added on. */
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) for_date?: string;
  @IsOptional() @IsInt() @Min(1) for_slot?: number | null;
}

export class ChangePunchDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsIn(['IGNORE', 'RESTORE', 'SET_TYPE']) action: 'IGNORE' | 'RESTORE' | 'SET_TYPE';
  /** For SET_TYPE: empty goes back to reading it from the time. */
  @IsOptional() @IsIn(PUNCH_ROLES) role?: PunchRole | null;
  /** The shift whose row it was changed on. */
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) for_date?: string;
  @IsOptional() @IsInt() @Min(1) for_slot?: number | null;
  /** Needed for everything but restoring. */
  @ValidateIf((dto) => dto.action !== 'RESTORE') @IsString() @IsNotEmpty({ message: 'Give a reason.' }) @MaxLength(200) reason?: string;
}
