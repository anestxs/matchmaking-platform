import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import {
  DISCORD_STATE_COOKIE,
  DISCORD_STATE_COOKIE_OPTIONS,
} from '../discord-state';
import { OAuthLoginException } from '../exceptions/oauth-login.exception';

@Injectable()
export class DiscordCallbackGuard extends AuthGuard('discord') {
  canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const expected = request.cookies?.[DISCORD_STATE_COOKIE] as
      | string
      | undefined;
    const received = request.query.state;
    response.clearCookie(DISCORD_STATE_COOKIE, DISCORD_STATE_COOKIE_OPTIONS);

    if (
      !expected ||
      typeof received !== 'string' ||
      !sameValue(expected, received)
    ) {
      throw new OAuthLoginException(
        'state_mismatch',
        'The Discord sign-in could not be verified.',
      );
    }

    return super.canActivate(context);
  }
}

function sameValue(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
