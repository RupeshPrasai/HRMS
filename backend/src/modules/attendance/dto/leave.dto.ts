import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class MarkLeaveDto {
  @IsString() @IsNotEmpty() company_id: string;
  @IsString() @IsNotEmpty() employee_id: string;
  @Matches(DAY, { message: 'from must be YYYY-MM-DD' }) from: string;
  @Matches(DAY, { message: 'to must be YYYY-MM-DD' }) to: string;
  @IsIn(['FULL', 'FIRST_HALF', 'SECOND_HALF']) portion: 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';
  @IsOptional() @IsString() @MaxLength(40) leave_type?: string | null;
  @IsString() @IsNotEmpty({ message: 'Give a reason.' }) @MaxLength(200) reason: string;
}
