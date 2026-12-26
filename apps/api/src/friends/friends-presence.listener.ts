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
  private readonly subscriptions: Subscription[] = [];

  constructor(
    private readonly realtime: RealtimeService,
    private readonly friends: FriendsService,
  ) {}

  onModuleInit() {
    this.subscriptions.push(
      this.realtime.presence$.subscribe((change) => {
        this.notifyFriends(change).catch((error: unknown) =>
          this.logger.warn(`Could not broadcast presence: ${String(error)}`),
        );
      }),
      this.realtime.activity$.subscribe((userIds) => {
        this.notifyActivity(userIds).catch((error: unknown) =>
          this.logger.warn(`Could not broadcast activity: ${String(error)}`),
        );
      }),
    );
  }

  onModuleDestroy() {
    for (const subscription of this.subscriptions) subscription.unsubscribe();
  }

  private async notifyActivity(userIds: string[]) {
    const friendIds = await this.friends.friendIdsOf(userIds);
    this.realtime.emitToUsers(friendIds, RealtimeEvent.FriendsChanged);
  }

  private async notifyFriends(change: PresenceChange) {
    const friendIds = await this.friends.friendIds(change.userId);
    this.realtime.emitToUsers(friendIds, RealtimeEvent.PresenceChanged, change);
  }
}
