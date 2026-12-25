import { IsNickname } from '../decorators/is-nickname.decorator';
import { IsTag } from '../decorators/is-tag.decorator';

export class UpdateProfileDto {
  @IsNickname()
  nickname!: string;

  @IsTag()
  tag!: string;
}
