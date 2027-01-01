import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateConnectorTokenDto {
  @IsString()
  company_id: string;

  @IsOptional()
  @IsString()
  location_id?: string;
}

export class RegisterConnectorDto {
  @IsString()
  @Length(20, 200)
  token: string;

  @IsString()
  @Length(1, 100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  machine_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  version?: string;
}

export class HeartbeatDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  version?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  machine_name?: string;
}
