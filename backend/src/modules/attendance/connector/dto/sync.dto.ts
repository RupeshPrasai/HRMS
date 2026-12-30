import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';

/** A device added from the connector app. It goes to the connector's own company and branch. */
export class ConnectorDeviceDto {
  @IsString()
  @Length(1, 100)
  name: string;

  @IsString()
  @Length(1, 60)
  ip_address: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  port: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  comm_key?: string;

  /** Read from the device by the app, so only a device that answered can be added. */
  @IsString()
  @Length(1, 64)
  serial_number: string;
}

export class SyncPunchDto {
  @IsString()
  @Length(1, 24)
  pin: string;

  /** The device's local clock, without a timezone. */
  @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)
  device_time: string;

  @IsInt()
  @Min(0)
  @Max(255)
  verify: number;

  @IsInt()
  @Min(0)
  @Max(255)
  state: number;
}

export const SYNC_OUTCOMES = ['OK', 'UNREACHABLE', 'AUTH_FAILED', 'FAILED'] as const;

export class SyncDto {
  @IsString()
  device_id: string;

  @IsIn(SYNC_OUTCOMES)
  outcome: (typeof SYNC_OUTCOMES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(64)
  serial_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  error?: string;

  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => SyncPunchDto)
  punches: SyncPunchDto[];
}
