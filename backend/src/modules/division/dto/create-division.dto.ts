import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const DIVISION_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const DIVISION_TYPES = ['Functional', 'Product', 'Geographic', 'Customer', 'Shared Services'] as const;

export class CreateDivisionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  /** Legal entity (company) the division belongs to. */
  @IsString()
  company_id: string;

  @IsString()
  business_unit_id: string;

  @IsOptional()
  @IsString()
  parent_id?: string | null;

  @IsOptional()
  @IsString()
  head_id?: string | null;

  @IsOptional()
  @IsString()
  budget_owner_id?: string | null;

  @IsOptional()
  @IsString()
  division_type?: string | null;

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

  @IsIn(DIVISION_STATUSES)
  status: (typeof DIVISION_STATUSES)[number];

  @IsOptional()
  @IsString()
  notes?: string | null;
}
