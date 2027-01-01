import { IsBoolean, IsNotEmpty, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

export class AddPunchDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() employee_id: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' }) date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'time must be HH:MM' }) time: string;
  @IsString() @IsNotEmpty({ message: 'Give a reason.' }) @MaxLength(200) reason: string;
}

export class IgnorePunchDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsBoolean() ignored: boolean;
  /** Needed to ignore a punch, not to restore it. */
  @ValidateIf((dto) => dto.ignored) @IsString() @IsNotEmpty({ message: 'Give a reason.' }) @MaxLength(200) reason?: string;
}
