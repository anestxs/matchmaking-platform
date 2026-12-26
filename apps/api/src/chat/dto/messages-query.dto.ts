import { IsOptional, IsUUID } from 'class-validator';

export class MessagesQueryDto {
  @IsOptional()
  @IsUUID()
  cursor?: string;
}
