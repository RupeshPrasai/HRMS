import { IsDateString } from 'class-validator';

export class EndEnrollmentDto {
  @IsDateString()
  end_date: string;
}
