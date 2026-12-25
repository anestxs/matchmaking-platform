import { Module } from '@nestjs/common';
import { OpenSkillRatingStrategy } from './openskill-rating.strategy';
import { RatingStrategy } from './rating-strategy';
import { RatingsController } from './ratings.controller';
import { RatingsService } from './ratings.service';

@Module({
  controllers: [RatingsController],
  providers: [
    RatingsService,
    { provide: RatingStrategy, useClass: OpenSkillRatingStrategy },
  ],
  exports: [RatingsService],
})
export class RatingsModule {}
