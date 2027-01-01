import { IsIn, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

export const DESIGNS = ['midnight-gold', 'glass-blue', 'corporate-blue', 'campus-navy', 'network-purple', 'warm-minimal'];

export class LoginPageDto {
  @IsIn(DESIGNS)
  design: string;

  /** "org:<id>" or "company:<id>" whose name and logo are shown; empty = first organization. */
  @IsString()
  @Matches(/^((org|company):[A-Za-z0-9_-]+)?$/)
  brand: string;

  /** Own background photo; empty = the design's drawing. */
  @ValidateIf((o) => o.background !== '')
  @MaxLength(900000)
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, { message: 'background must be a base64 image' })
  background: string;
}
