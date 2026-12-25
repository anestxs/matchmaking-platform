import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { RatingsModule } from '../ratings/ratings.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule, RatingsModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
