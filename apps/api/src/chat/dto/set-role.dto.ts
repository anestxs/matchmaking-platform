import { IsEnum } from 'class-validator';
import { ConversationRole } from '@matchmaking/db';

export class SetRoleDto {
  @IsEnum(ConversationRole)
  role!: ConversationRole;
}
