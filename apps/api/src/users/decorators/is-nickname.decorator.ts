import { applyDecorators } from '@nestjs/common';
import { IsString, Length, Matches } from 'class-validator';

export function IsNickname() {
  return applyDecorators(
    IsString(),
    Length(3, 20, { message: 'Nickname must be 3 to 20 characters.' }),
    Matches(/^[a-zA-Z0-9_]+$/, {
      message: 'Nickname: letters, digits and underscore only.',
    }),
  );
}
