import { ArrayMaxSize, ArrayMinSize, IsUUID } from 'class-validator';

export class AddMembersDto {
  @ArrayMinSize(1)
  @ArrayMaxSize(49)
  @IsUUID('all', { each: true })
  userIds!: string[];
}
