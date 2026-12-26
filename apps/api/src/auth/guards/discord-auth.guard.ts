import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { randomBytes } from 'node:crypto';
import {
  DISCORD_STATE_COOKIE,
  DISCORD_STATE_COOKIE_OPTIONS,
  DISCORD_STATE_TTL_MS,
} from '../discord-state';

@Injectable()
export class DiscordAuthGuard extends AuthGuard('discord') {
  getAuthenticateOptions(context: ExecutionContext) {
    const response = context.switchToHttp().getResponse<Response>();
    const state = randomBytes(32).toString('base64url');

    response.cookie(DISCORD_STATE_COOKIE, state, {
      ...DISCORD_STATE_COOKIE_OPTIONS,
      maxAge: DISCORD_STATE_TTL_MS,
    });

    return { state };
  }
}
