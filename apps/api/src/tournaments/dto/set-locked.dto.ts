import { IsBoolean } from 'class-validator';

export class SetLockedDto {
  @IsBoolean()
  locked!: boolean;
}
