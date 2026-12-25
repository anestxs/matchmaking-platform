import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsNickname } from '../../users/decorators/is-nickname.decorator';
import { IsTag } from '../../users/decorators/is-tag.decorator';

export class RegisterDto {
  @IsNickname()
  nickname!: string;

  @IsTag()
  tag!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
