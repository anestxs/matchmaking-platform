import { IsUUID } from 'class-validator';

export class SwapParticipantsDto {
  @IsUUID()
  withUserId!: string;
}
