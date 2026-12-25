import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { OAuthLinkException } from '../exceptions/oauth-link.exception';

@Catch()
@Injectable()
export class DiscordLinkErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(DiscordLinkErrorFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const reason =
      exception instanceof OAuthLinkException ? exception.reason : 'failed';

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        'Discord linking failed unexpectedly',
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const target = new URL(
      '/settings',
      this.config.getOrThrow<string>('FRONTEND_URL'),
    );
    target.searchParams.set('tab', 'connections');
    target.searchParams.set('error', `discord_${reason}`);

    response.redirect(target.toString());
  }
}
