import { Matches } from 'class-validator';

export class JoinTournamentDto {
  @Matches(/^\d{8}$/, { message: 'The code has 8 digits.' })
  code!: string;
}
