import { IsOptional, IsUUID } from 'class-validator';

export class MatchHistoryQueryDto {
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @IsOptional()
  @IsUUID()
  userId?: string;
}
