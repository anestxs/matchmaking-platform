import { IsEnum } from 'class-validator';
import { TournamentRole } from '@matchmaking/db';

export class SetParticipantRoleDto {
  @IsEnum(TournamentRole)
  role!: TournamentRole;
}
