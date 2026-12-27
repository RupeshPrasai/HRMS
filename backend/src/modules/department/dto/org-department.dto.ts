import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class OrgCreateDepartmentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @IsOptional() @IsString() description?: string | null;

  @IsString() company_id: string;
  @IsString() division_id: string;
  @IsOptional() @IsString() parent_id?: string | null;

  /** Head of Department. */
  @IsOptional() @IsString() manager_id?: string | null;
  @IsOptional() @IsString() budget_owner_id?: string | null;
  @IsOptional() @IsString() cost_center_id?: string | null;

  @IsOptional() @IsString() department_type?: string | null;
  @IsOptional() @IsString() contact_email?: string | null;
  @IsOptional() @IsString() contact_phone?: string | null;

  @IsString() effective_start: string;
  @IsOptional() @IsString() effective_end?: string | null;

  @IsIn(['ACTIVE', 'INACTIVE'])
  status: 'ACTIVE' | 'INACTIVE';

  @IsOptional() @IsString() notes?: string | null;
}

export class OrgUpdateDepartmentDto extends PartialType(OrgCreateDepartmentDto) {}
