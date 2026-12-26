export type Rated = { mmr: number };

export type BracketPair<T> = [T | null, T | null];

export function pickTeam(
  sizes: ReadonlyMap<number, number>,
  teamSize: number,
  teamCount: number,
): number | null {
  let best: number | null = null;
  let bestSize = 0;

  for (let team = 1; team <= teamCount; team += 1) {
    const size = sizes.get(team) ?? 0;
    if (size > bestSize && size < teamSize) {
      best = team;
      bestSize = size;
    }
  }

  if (best !== null) return best;

  for (let team = 1; team <= teamCount; team += 1) {
    if (!sizes.get(team)) return team;
  }

  return null;
}

export function averageMmr(players: Rated[]): number {
  if (players.length === 0) return 0;
  return Math.round(
    players.reduce((sum, player) => sum + player.mmr, 0) / players.length,
  );
}

export function bracketSize(teamCount: number): number {
  let size = 2;
  while (size < teamCount) size *= 2;
  return size;
}

export function seedPositions(size: number): number[] {
  let positions = [1];

  while (positions.length < size) {
    const next = positions.length * 2 + 1;
    positions = positions.flatMap((seed) => [seed, next - seed]);
  }

  return positions;
}

export function firstRound<T>(seeded: T[]): BracketPair<T>[] {
  const positions = seedPositions(bracketSize(seeded.length));
  const pairs: BracketPair<T>[] = [];

  for (let index = 0; index < positions.length; index += 2) {
    pairs.push([
      seeded[positions[index] - 1] ?? null,
      seeded[positions[index + 1] - 1] ?? null,
    ]);
  }

  return pairs;
}

export function roundCount(teamCount: number): number {
  return Math.log2(bracketSize(teamCount));
}
