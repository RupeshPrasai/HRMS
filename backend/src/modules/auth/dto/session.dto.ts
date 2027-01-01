import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RefreshDto {
  @IsString()
  refreshToken: string;
}

export class VerifySessionDto {
  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  token: string;

  // bcrypt ignores everything past 72 bytes.
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}

export class ChangePasswordDto {
  @IsString() currentPassword: string;
  @IsString() @MinLength(8) @MaxLength(72) newPassword: string;
}
