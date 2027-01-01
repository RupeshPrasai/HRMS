import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsNotEmptyObject, ValidateNested } from 'class-validator';
import { AUDIENCES, Audience } from './directory.config';

class FieldsDto {
  @IsBoolean() location: boolean;
  @IsBoolean() mobile: boolean;
  @IsBoolean() email: boolean;
  @IsBoolean() workExt: boolean;
  @IsBoolean() workPhone: boolean;
  @IsBoolean() department: boolean;
  @IsBoolean() directReports: boolean;
  @IsBoolean() division: boolean;
  @IsBoolean() manager: boolean;
  @IsBoolean() facebook: boolean;
  @IsBoolean() linkedin: boolean;
  @IsBoolean() twitter: boolean;
}

export class DirectoryConfigDto {
  @IsBoolean() orgChartEnabled: boolean;
  @IsIn(AUDIENCES) orgChartAudience: Audience;
  @IsBoolean() directoryEnabled: boolean;
  @IsIn(AUDIENCES) directoryAudience: Audience;

  @IsNotEmptyObject()
  @ValidateNested()
  @Type(() => FieldsDto)
  fields: FieldsDto;
}
