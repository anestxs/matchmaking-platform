import { OpenSkillRatingStrategy } from './openskill-rating.strategy';

describe('OpenSkillRatingStrategy', () => {
  const strategy = new OpenSkillRatingStrategy();

  it('starts a new player at a displayed rating of 1000', () => {
    expect(strategy.displayed(strategy.initial())).toBeCloseTo(1000);
  });

  it('raises the winners and lowers the losers', () => {
    const start = strategy.initial();
    const { winners, losers } = strategy.rateMatch({
      winners: [start, start],
      losers: [start, start],
    });

    for (const winner of winners) {
      expect(winner.mu).toBeGreaterThan(start.mu);
      expect(winner.sigma).toBeLessThan(start.sigma);
    }
    for (const loser of losers) {
      expect(loser.mu).toBeLessThan(start.mu);
    }
  });

  it('moves an underdog win more than a favourite win', () => {
    const strong = { mu: 35, sigma: 3 };
    const weak = { mu: 20, sigma: 3 };

    const upset = strategy.rateMatch({ winners: [weak], losers: [strong] });
    const expected = strategy.rateMatch({ winners: [strong], losers: [weak] });

    expect(upset.winners[0].mu - weak.mu).toBeGreaterThan(
      expected.winners[0].mu - strong.mu,
    );
  });
});
