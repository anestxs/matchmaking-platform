import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { ChatModule } from '../chat/chat.module';
import { TournamentsModule } from '../tournaments/tournaments.module';
import { RatingsModule } from '../ratings/ratings.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule, RatingsModule, ChatModule, TournamentsModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
