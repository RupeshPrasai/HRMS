import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNumber,
  ValidateNested,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const PAY_GROUPS = ['ALL', 'CONTRACT', 'FULL_TIME', 'FURLOUGHED', 'PART_TIME', 'TERMINATED', 'EVERYONE_ELSE'];

/** Who a holiday is for. An employee is included if they match any of the lists. */
export class HolidayAudienceDto {
  @IsBoolean()
  all: boolean;

  @IsArray() @IsString({ each: true }) departments: string[];
  @IsArray() @IsString({ each: true }) divisions: string[];
  @IsArray() @IsString({ each: true }) locations: string[];
  @IsArray() @IsString({ each: true }) employment_types: string[];
  @IsArray() @IsString({ each: true }) job_titles: string[];
  @IsArray() @IsString({ each: true }) people: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) excluded?: string[];
}

export class HolidayPayRowDto {
  @IsNumber()
  @Min(0)
  @Max(24)
  hours: number;

  @IsIn(PAY_GROUPS)
  group: string;
}

export class HolidayPayDto {
  @IsIn(['HOURS', 'RATE'])
  mode: 'HOURS' | 'RATE';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => HolidayPayRowDto)
  rows?: HolidayPayRowDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  rate?: number;
}

export class CreateHolidayDto {
  @IsString()
  @IsNotEmpty({ message: 'Holiday name is required' })
  @MaxLength(120)
  name: string;

  @IsDateString({}, { message: 'Date must be a valid date (YYYY-MM-DD)' })
  date: string;

  @IsOptional()
  @IsIn(['PUBLIC', 'OPTIONAL'])
  type?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  country?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsDateString({}, { message: '"To" must be a valid date (YYYY-MM-DD)' })
  end_date?: string | null;

  @IsOptional()
  @IsBoolean()
  hidden?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => HolidayAudienceDto)
  audience?: HolidayAudienceDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => HolidayPayDto)
  pay?: HolidayPayDto | null;
}

export class UpdateHolidayDto extends CreateHolidayDto {}

export class CopyHolidaysDto {
  @IsInt()
  @Min(1900)
  @Max(2999)
  from_year: number;

  @IsInt()
  @Min(1900)
  @Max(2999)
  to_year: number;
}
