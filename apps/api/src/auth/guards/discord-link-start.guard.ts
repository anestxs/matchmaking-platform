import { ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { DiscordLinkGuard } from './discord-link.guard';
import { OAuthLinkException } from '../exceptions/oauth-link.exception';
import { TokenService } from '../token.service';

@Injectable()
export class DiscordLinkStartGuard extends DiscordLinkGuard {
  constructor(private readonly tokens: TokenService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const token = context.switchToHttp().getRequest<Request>().query.token;

    if (
      typeof token !== 'string' ||
      !(await this.tokens.isLinkTokenActive(token))
    ) {
      throw new OAuthLinkException(
        'link_expired',
        'The Discord connection link has expired.',
      );
    }

    return (await super.canActivate(context)) as boolean;
  }
}
