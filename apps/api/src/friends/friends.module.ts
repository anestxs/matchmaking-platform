import { Module } from '@nestjs/common';
import { FriendsPresenceListener } from './friends-presence.listener';
import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';

@Module({
  controllers: [FriendsController],
  providers: [FriendsService, FriendsPresenceListener],
})
export class FriendsModule {}
