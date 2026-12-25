import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { seconds, Throttle } from '@nestjs/throttler';
import { JoinQueueDto } from './dto/join-queue.dto';
import { QueueService } from './queue.service';
import { ReadyCheckService } from './ready-check.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('queue')
export class QueueController {
  constructor(
    private readonly queue: QueueService,
    private readonly readyChecks: ReadyCheckService,
  ) {}

  @Get()
  status(@CurrentUser() user: { userId: string }) {
    return this.queue.status(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: seconds(60) } })
  join(@CurrentUser() user: { userId: string }, @Body() dto: JoinQueueDto) {
    return this.queue.join(user.userId, dto);
  }

  @Delete()
  leave(@CurrentUser() user: { userId: string }) {
    return this.queue.leave(user.userId);
  }

  @Post('accept')
  @HttpCode(HttpStatus.OK)
  accept(@CurrentUser() user: { userId: string }) {
    return this.readyChecks.accept(user.userId);
  }

  @Post('decline')
  @HttpCode(HttpStatus.OK)
  decline(@CurrentUser() user: { userId: string }) {
    return this.readyChecks.decline(user.userId);
  }
}
