import { IsBoolean, IsInt, IsOptional, IsString, Length, Max, Min, MaxLength } from 'class-validator';

export class CreateAttendanceDeviceDto {
  @IsString()
  company_id: string;

  @IsOptional()
  @IsString()
  location_id?: string;

  @IsString()
  @Length(1, 100)
  name: string;

  @IsString()
  @MaxLength(60)
  ip_address: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  serial_number?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number;

  /** Comm key (the device password). Blank or omitted means 0, which is the device default. */
  @IsOptional()
  @IsString()
  @MaxLength(32)
  comm_key?: string;

  /** IP addresses or ranges the device may push records from, comma separated. Blank turns push off. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  push_allowed_ips?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  sync_interval_minutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  timeout_seconds?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
