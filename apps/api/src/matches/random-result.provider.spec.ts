import { RandomResultProvider } from './random-result.provider';

describe('RandomResultProvider', () => {
  const provider = new RandomResultProvider();
  const match = { id: 'match', teamIds: ['team-a', 'team-b'] };

  it('always picks one of the teams', async () => {
    for (let i = 0; i < 50; i++) {
      expect(match.teamIds).toContain(await provider.winnerOf(match));
    }
  });

  it('gives both teams a chance to win', async () => {
    const winners = new Set<string>();
    for (let i = 0; i < 200; i++) {
      winners.add(await provider.winnerOf(match));
    }
    expect(winners).toEqual(new Set(match.teamIds));
  });
});
