import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class FiscalYearMonthDto {
  @IsInt()
  month_no: number;

  @IsString()
  @IsNotEmpty({ message: 'Month display name is required' })
  @MaxLength(60)
  display_name: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;
}

export class CreateFiscalYearDto {
  @IsString()
  @IsNotEmpty({ message: 'Fiscal year name is required' })
  @MaxLength(120)
  name: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;

  @IsDateString()
  applicable_from: string;

  @IsDateString()
  applicable_to: string;

  @IsOptional()
  @IsIn(['Global', 'Company'])
  category?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(14)
  @ValidateNested({ each: true })
  @Type(() => FiscalYearMonthDto)
  months?: FiscalYearMonthDto[];
}

export class UpdateFiscalYearDto extends CreateFiscalYearDto {}
