import { IsString, IsOptional } from 'class-validator';

export class CreateBusinessUnitDto {
  @IsString()
  company_id: string;

  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}
