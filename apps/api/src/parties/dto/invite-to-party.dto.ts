import { IsUUID } from 'class-validator';

export class InviteToPartyDto {
  @IsUUID()
  userId!: string;
}
