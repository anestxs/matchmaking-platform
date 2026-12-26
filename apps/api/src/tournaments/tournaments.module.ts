import { Module } from '@nestjs/common';
import { TournamentsController } from './tournaments.controller';
import { TournamentsService } from './tournaments.service';
import { MatchesModule } from '../matches/matches.module';
import { QueueStore } from '../queue/queue-store';
import { RatingsModule } from '../ratings/ratings.module';

@Module({
  imports: [MatchesModule, RatingsModule],
  controllers: [TournamentsController],
  providers: [TournamentsService, QueueStore],
  exports: [TournamentsService],
})
export class TournamentsModule {}
