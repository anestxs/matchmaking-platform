import { findMatch, type MatchableTicket } from './match-finder';

const NOW = 1_000_000;

let sequence = 0;
function ticket(mmr: number[], waitedSeconds = 0): MatchableTicket {
  sequence += 1;
  return {
    id: `t${sequence}`,
    userIds: mmr.map((_, index) => `u${sequence}-${index}`),
    mmr,
    enqueuedAt: NOW - waitedSeconds * 1000 - sequence,
  };
}

const sizes = (team: MatchableTicket[]) =>
  team.reduce((sum, entry) => sum + entry.userIds.length, 0);
const total = (team: MatchableTicket[]) =>
  team.reduce((sum, entry) => sum + entry.mmr.reduce((a, b) => a + b, 0), 0);

describe('findMatch', () => {
  it('pairs two solo players for 1v1', () => {
    const result = findMatch([ticket([1000]), ticket([1050])], 1, NOW);
    expect(result?.map(sizes)).toEqual([1, 1]);
  });

  it('returns nothing when there are not enough players', () => {
    expect(
      findMatch([ticket([1000]), ticket([1000]), ticket([1000])], 2, NOW),
    ).toBeNull();
  });

  it('keeps parties whole and fills teams to the mode size', () => {
    const trio = ticket([1000, 1000, 1000]);
    const duo = ticket([1000, 1000]);
    const solos = Array.from({ length: 5 }, () => ticket([1000]));

    const result = findMatch([trio, duo, ...solos], 5, NOW);

    expect(result?.map(sizes)).toEqual([5, 5]);
    const placed = result?.flat() ?? [];
    expect(placed).toContain(trio);
    expect(placed).toContain(duo);
  });

  it('balances teams by rating', () => {
    const players = [1000, 1100, 1200, 1300].map((mmr) => ticket([mmr], 30));
    const result = findMatch(players, 2, NOW);

    expect(result).not.toBeNull();
    const [teamA, teamB] = result ?? [[], []];
    expect(Math.abs(total(teamA) - total(teamB))).toBe(0);
  });

  it('does not match players far apart until they have waited', () => {
    const low = ticket([1000]);
    const high = ticket([1600]);
    expect(findMatch([low, high], 1, NOW)).toBeNull();

    const waitedLow = ticket([1000], 60);
    expect(findMatch([waitedLow, high], 1, NOW)?.flat()).toHaveLength(2);
  });

  it('skips a ticket larger than the team size', () => {
    const tooBig = ticket([1000, 1000, 1000]);
    const result = findMatch([tooBig, ticket([1000]), ticket([1000])], 1, NOW);
    expect(result?.flat()).not.toContain(tooBig);
  });
});
