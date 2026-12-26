import { IsNickname } from '../../users/decorators/is-nickname.decorator';
import { IsTag } from '../../users/decorators/is-tag.decorator';

export class InviteToTournamentDto {
  @IsNickname()
  nickname!: string;

  @IsTag()
  tag!: string;
}
