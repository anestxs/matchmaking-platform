import { Module } from '@nestjs/common';
import { MatchResultProvider } from './match-result-provider';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';
import { RandomResultProvider } from './random-result.provider';
import { RatingsModule } from '../ratings/ratings.module';

@Module({
  imports: [RatingsModule],
  controllers: [MatchesController],
  providers: [
    MatchesService,
    { provide: MatchResultProvider, useClass: RandomResultProvider },
  ],
  exports: [MatchesService],
})
export class MatchesModule {}
