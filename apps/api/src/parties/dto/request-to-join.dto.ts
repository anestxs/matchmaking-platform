import { IsUUID } from 'class-validator';

export class RequestToJoinDto {
  @IsUUID()
  partyId!: string;
}
