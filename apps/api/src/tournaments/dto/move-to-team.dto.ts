import { IsInt, Max, Min } from 'class-validator';

export class MoveToTeamDto {
  @IsInt()
  @Min(1)
  @Max(16)
  team!: number;
}
