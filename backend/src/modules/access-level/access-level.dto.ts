import { IsArray, IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateAccessLevelDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsObject() access: Record<string, string>;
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
