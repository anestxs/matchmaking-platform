import { applyDecorators } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';

export function IsTag() {
  return applyDecorators(
    IsString(),
    Matches(/^\d{4}$/, { message: 'Tag must be exactly 4 digits.' }),
  );
}
