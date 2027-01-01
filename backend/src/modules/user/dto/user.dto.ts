import { ArrayNotEmpty, IsArray, IsBoolean, IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional() @IsString() first_name?: string;
  @IsOptional() @IsString() middle_name?: string;
  @IsOptional() @IsString() last_name?: string;
  @IsOptional() @IsEmail() email?: string;

  /** Employee record id; null or "" removes the link. */
  @IsOptional() @IsString() employee_id?: string | null;

  @IsOptional() @IsArray() @ArrayNotEmpty() @IsString({ each: true }) roles?: string[];
  @IsOptional() @IsBoolean() is_active?: boolean;
  @IsOptional() @IsString() @MaxLength(300) deactivation_reason?: string;
  @IsOptional() @IsString() @MinLength(8) @MaxLength(72) password?: string;
  /** Applies to the password sent with it. Defaults to true: someone else chose it. */
  @IsOptional() @IsBoolean() must_change_password?: boolean;
  /** Email the user their sign-in details, including the password sent with it. */
  @IsOptional() @IsBoolean() invite?: boolean;
}

export class CreateUserDto extends UpdateUserDto {
  @IsString() @MinLength(3) username: string;
  @IsEmail() email: string;
}

export class RolePermissionsDto {
  @IsArray()
  @Matches(/^[A-Z]+:[A-Z]+$/, { each: true })
  permissions: string[];
}
