import { Module } from '@nestjs/common';
import { MatchmakerService } from './matchmaker.service';
import { QueueStore } from './queue-store';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';
import { ReadyCheckService } from './ready-check.service';
import { MatchesModule } from '../matches/matches.module';
import { PartiesModule } from '../parties/parties.module';
import { RatingsModule } from '../ratings/ratings.module';

@Module({
  imports: [PartiesModule, RatingsModule, MatchesModule],
  controllers: [QueueController],
  providers: [QueueStore, QueueService, ReadyCheckService, MatchmakerService],
})
export class QueueModule {}
