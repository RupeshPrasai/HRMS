import { ArrayNotEmpty, IsArray, IsBoolean, IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional() @IsString() first_name?: string;
  @IsOptional() @IsString() last_name?: string;
  @IsOptional() @IsEmail() email?: string;

  /** Employee record id; null or "" removes the link. */
  @IsOptional() @IsString() employee_id?: string | null;

  @IsOptional() @IsArray() @ArrayNotEmpty() @IsString({ each: true }) roles?: string[];
  @IsOptional() @IsBoolean() is_active?: boolean;
  @IsOptional() @IsString() @MinLength(8) @MaxLength(72) password?: string;
}

export class CreateUserDto extends UpdateUserDto {
  @IsString() @MinLength(3) username: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}

export class RolePermissionsDto {
  @IsArray()
  @Matches(/^[A-Z]+:[A-Z]+$/, { each: true })
  permissions: string[];
}
