import {
  bracketSize,
  firstRound,
  pickTeam,
  roundCount,
  seedPositions,
} from './bracket';

describe('pickTeam', () => {
  const sizes = (entries: [number, number][]) => new Map(entries);

  it('fills the team closest to complete first', () => {
    expect(
      pickTeam(
        sizes([
          [1, 1],
          [2, 2],
        ]),
        3,
        4,
      ),
    ).toBe(2);
  });

  it('prefers the lower team number on a tie', () => {
    expect(
      pickTeam(
        sizes([
          [1, 1],
          [3, 1],
        ]),
        3,
        4,
      ),
    ).toBe(1);
  });

  it('opens the first empty team when the others are full', () => {
    expect(
      pickTeam(
        sizes([
          [1, 2],
          [3, 2],
        ]),
        2,
        4,
      ),
    ).toBe(2);
  });

  it('returns nothing when every team is full', () => {
    expect(
      pickTeam(
        sizes([
          [1, 1],
          [2, 1],
        ]),
        1,
        2,
      ),
    ).toBeNull();
  });
});

describe('bracket layout', () => {
  it('rounds the size up to a power of two', () => {
    expect([1, 2, 3, 4, 5, 8, 9].map(bracketSize)).toEqual([
      2, 2, 4, 4, 8, 8, 16,
    ]);
    expect(roundCount(5)).toBe(3);
  });

  it('keeps the top seeds apart until the final', () => {
    expect(seedPositions(4)).toEqual([1, 4, 2, 3]);
    expect(seedPositions(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });

  it('gives byes to the top seeds', () => {
    expect(firstRound(['A', 'B', 'C'])).toEqual([
      ['A', null],
      ['B', 'C'],
    ]);
  });

  it('never pairs two byes', () => {
    for (let count = 2; count <= 16; count += 1) {
      const seeded = Array.from({ length: count }, (_, index) => index);
      expect(
        firstRound(seeded).every(([a, b]) => a !== null || b !== null),
      ).toBe(true);
    }
  });
});
