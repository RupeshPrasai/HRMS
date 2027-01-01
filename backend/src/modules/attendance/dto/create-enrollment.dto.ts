import { IsDateString, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateEnrollmentDto {
  @IsString()
  employee_id: string;

  /** The number the person uses on the device. Digits only; unique within the company. */
  @IsString()
  @Length(1, 16)
  @Matches(/^[0-9]+$/, { message: 'Device PIN must contain digits only' })
  device_pin: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;
}
