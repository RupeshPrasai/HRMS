import { IsArray, IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { LevelScope, SCOPES } from '@/common/auth/menu-access';

export class UpdateAccessLevelDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsObject() access: Record<string, string>;
  /** Page address -> none | view | edit. null = this level does not control the menus. Left out = unchanged. */
  @IsOptional() @IsObject() menus?: Record<string, string> | null;
  @IsOptional() @IsIn(SCOPES) scope?: LevelScope | null;
}

export class CreateAccessLevelDto extends UpdateAccessLevelDto {
  @IsIn(['employee', 'manager', 'custom']) type: string;
}

export class MembersDto {
  @IsArray() @IsString({ each: true }) employee_ids: string[];
}

/** Levels kept in a browser before they were saved on the server. */
export class ImportLevelsDto {
  @IsArray() levels: unknown[];
}
