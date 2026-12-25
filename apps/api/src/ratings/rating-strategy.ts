export type SkillRating = { mu: number; sigma: number };

export type RatedMatch = { winners: SkillRating[]; losers: SkillRating[] };

export abstract class RatingStrategy {
  abstract initial(): SkillRating;
  abstract displayed(rating: SkillRating): number;
  abstract rateMatch(match: RatedMatch): RatedMatch;
}
