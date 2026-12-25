import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { seconds, Throttle } from '@nestjs/throttler';
import { MatchHistoryQueryDto } from './dto/match-history-query.dto';
import { MatchesService } from './matches.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Get('current')
  current(@CurrentUser() user: { userId: string }) {
    return this.matches.current(user.userId);
  }

  @Get('history')
  history(
    @CurrentUser() user: { userId: string },
    @Query() { cursor, userId }: MatchHistoryQueryDto,
  ) {
    return this.matches.history(userId ?? user.userId, cursor);
  }

  @Get(':id')
  get(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.matches.get(user.userId, id);
  }

  @Post(':id/finish')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: seconds(60) } })
  finish(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.matches.finish(user.userId, id);
  }
}
