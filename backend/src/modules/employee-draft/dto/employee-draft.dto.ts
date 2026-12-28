import { IsNotEmpty, IsObject } from 'class-validator';

export class SaveDraftDto {
  @IsObject() @IsNotEmpty() data: Record<string, unknown>;
}
