import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsString, Length } from 'class-validator';
import { Mode } from '@matchmaking/db';

export const TOURNAMENT_SIZES = [2, 4, 8, 16] as const;

export class CreateTournamentDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(3, 50)
  name!: string;

  @IsEnum(Mode)
  mode!: Mode;

  @IsIn(TOURNAMENT_SIZES)
  maxEntries!: number;
}
