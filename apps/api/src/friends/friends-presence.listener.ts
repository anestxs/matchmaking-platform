import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Subscription } from 'rxjs';
import { FriendsService } from './friends.service';
import {
  type PresenceChange,
  RealtimeEvent,
} from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class FriendsPresenceListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FriendsPresenceListener.name);
  private subscription?: Subscription;

  constructor(
    private readonly realtime: RealtimeService,
    private readonly friends: FriendsService,
  ) {}

  onModuleInit() {
    this.subscription = this.realtime.presence$.subscribe((change) => {
      this.notifyFriends(change).catch((error: unknown) =>
        this.logger.warn(`Could not broadcast presence: ${String(error)}`),
      );
    });
  }

  onModuleDestroy() {
    this.subscription?.unsubscribe();
  }

  private async notifyFriends(change: PresenceChange) {
    const friendIds = await this.friends.friendIds(change.userId);
    this.realtime.emitToUsers(friendIds, RealtimeEvent.PresenceChanged, change);
  }
}
