import { ArrayMaxSize, ArrayMinSize, IsUUID } from 'class-validator';
import { GroupNameDto } from './group-name.dto';

export class CreateGroupDto extends GroupNameDto {
  @ArrayMinSize(1)
  @ArrayMaxSize(49)
  @IsUUID('all', { each: true })
  memberIds!: string[];
}
