import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export const FIELD_TYPES = ['text', 'email', 'number', 'date', 'select', 'area', 'file'];

export class CreateCategoryDto {
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
}

export class CreateSubcategoryDto {
  @IsString() @IsNotEmpty() category_id: string;
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
}

export class CreateFieldDto {
  @IsString() @IsNotEmpty() subcategory_id: string;
  @IsString()
  @Matches(/^[a-z][a-z0-9_]{1,59}$/, { message: 'key must be lowercase letters, digits and underscores' })
  key: string;
  @IsString() @IsNotEmpty() @MaxLength(80) label: string;
  @IsOptional() @IsIn(FIELD_TYPES) field_type?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) options?: string[];
  @IsOptional() @IsBoolean() required?: boolean;
  @IsOptional() @IsBoolean() locked?: boolean;
}

export class SelectionDto {
  @IsArray() @IsString({ each: true }) keys: string[];
}
