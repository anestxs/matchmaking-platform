import { IsEnum, IsOptional } from 'class-validator';
import { Mode } from '@matchmaking/db';

export class JoinQueueDto {
  @IsOptional()
  @IsEnum(Mode)
  mode?: Mode;
}
