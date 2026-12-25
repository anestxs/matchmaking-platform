import { IsIn } from 'class-validator';
import { Mode } from '@matchmaking/db';
import { PARTY_MODES } from '../party-view';

export class UpdatePartyDto {
  @IsIn(PARTY_MODES)
  mode!: Mode;
}
