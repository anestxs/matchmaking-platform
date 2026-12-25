import { Injectable } from '@nestjs/common';
import { ordinal, rate, rating } from 'openskill';
import {
  type RatedMatch,
  RatingStrategy,
  type SkillRating,
} from './rating-strategy';

const DISPLAY_SCALE = { alpha: 40, target: 1000 };

@Injectable()
export class OpenSkillRatingStrategy extends RatingStrategy {
  initial(): SkillRating {
    const { mu, sigma } = rating();
    return { mu, sigma };
  }

  displayed(skill: SkillRating): number {
    return ordinal(skill, DISPLAY_SCALE);
  }

  rateMatch({ winners, losers }: RatedMatch): RatedMatch {
    const [ratedWinners, ratedLosers] = rate([winners, losers], {
      rank: [1, 2],
    });
    return { winners: ratedWinners, losers: ratedLosers };
  }
}
