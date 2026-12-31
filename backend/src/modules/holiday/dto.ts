import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class HolidayTargetDto {
  @IsIn(['location', 'department', 'employee'])
  type: 'location' | 'department' | 'employee';

  @IsString()
  @IsNotEmpty()
  target_id: string;
}

export class HolidayDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @Matches(DAY, { message: 'start_date must be YYYY-MM-DD' })
  start_date: string;

  @Matches(DAY, { message: 'end_date must be YYYY-MM-DD' })
  end_date: string;

  @IsOptional()
  @IsBoolean()
  repeats_yearly?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => HolidayTargetDto)
  targets?: HolidayTargetDto[];
}

export class NewHolidayDto extends HolidayDto {
  @IsOptional()
  @IsIn(['custom', 'standard', 'import'])
  source?: 'custom' | 'standard' | 'import';

  @IsOptional()
  @IsString()
  @MaxLength(2)
  country_code?: string;
}

export class AddHolidaysDto {
  @IsString()
  @IsNotEmpty()
  company_id: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => NewHolidayDto)
  holidays: NewHolidayDto[];
}
