import { IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

export const BU_SCOPES = ['ORGANIZATION', 'COMPANY'] as const;
export const BU_STATUSES = ['ACTIVE', 'INACTIVE'] as const;

export class CreateBusinessUnitDto {
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code: string;

  @IsOptional()
  @IsString()
  description?: string;

  /** ORGANIZATION = all companies; COMPANY = the given company (and its subsidiaries). */
  @IsIn(BU_SCOPES)
  scope_type: (typeof BU_SCOPES)[number];

  @ValidateIf((o) => o.scope_type === 'COMPANY')
  @IsString()
  company_id?: string;

  @IsOptional()
  @IsString()
  parent_id?: string | null;

  @IsOptional()
  @IsString()
  head_id?: string | null;

  @IsOptional()
  @IsString()
  contact_email?: string | null;

  @IsOptional()
  @IsString()
  contact_phone?: string | null;

  @IsString()
  effective_start: string;

  @IsOptional()
  @IsString()
  effective_end?: string | null;

  @IsIn(BU_STATUSES)
  status: (typeof BU_STATUSES)[number];

  @IsOptional()
  @IsString()
  notes?: string | null;
}
