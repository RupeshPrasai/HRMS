import { IsString, IsEmail, IsOptional, IsUrl, IsDateString, Matches, MaxLength } from 'class-validator';

const IMAGE_SOURCE = /^(https?:\/\/\S+|data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+)$/;

export class CreateOrganizationDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  abbreviation?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(900000)
  @Matches(IMAGE_SOURCE, { message: 'logo_url must be an http(s) URL or a base64 image' })
  logo_url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(900000)
  @Matches(IMAGE_SOURCE, { message: 'header_logo_url must be an http(s) URL or a base64 image' })
  header_logo_url?: string;

  @IsOptional()
  @IsUrl()
  website?: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  postal_code?: string;

  @IsOptional()
  @IsString()
  ownership?: string;

  @IsOptional()
  @IsString()
  org_size?: string;

  @IsOptional()
  @IsString()
  industry_type?: string;

  @IsOptional()
  @IsString()
  parent_company?: string;

  @IsOptional()
  @IsString()
  vat_pan_no?: string;

  @IsOptional()
  @IsString()
  registration_no?: string;

  @IsOptional()
  @IsString()
  org_head?: string;

  @IsOptional()
  @IsString()
  administrator?: string;

  @IsOptional()
  @IsDateString()
  established_on?: string;
}
