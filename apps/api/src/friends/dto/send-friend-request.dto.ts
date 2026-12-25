import { IsNickname } from '../../users/decorators/is-nickname.decorator';
import { IsTag } from '../../users/decorators/is-tag.decorator';

export class SendFriendRequestDto {
  @IsNickname()
  nickname!: string;

  @IsTag()
  tag!: string;
}
