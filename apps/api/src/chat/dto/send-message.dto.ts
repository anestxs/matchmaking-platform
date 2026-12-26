import { IsOptional, IsUUID } from 'class-validator';
import { MessageBodyDto } from './message-body.dto';

export class SendMessageDto extends MessageBodyDto {
  @IsOptional()
  @IsUUID()
  replyToId?: string;
}
