export type MatchableTicket = {
  id: string;
  userIds: string[];
  mmr: number[];
  enqueuedAt: number;
};

export const SEARCH = {
  baseWindow: 100,
  windowPerSecond: 10,
  maxWindow: 1000,
  maxCandidates: 10,
};

const averageMmr = (ticket: MatchableTicket) =>
  ticket.mmr.reduce((sum, value) => sum + value, 0) / ticket.mmr.length;

const totalMmr = (tickets: MatchableTicket[]) =>
  tickets.reduce(
    (sum, ticket) => sum + ticket.mmr.reduce((acc, value) => acc + value, 0),
    0,
  );

export function searchWindow(ticket: MatchableTicket, now: number) {
  const waitedSeconds = Math.max(0, (now - ticket.enqueuedAt) / 1000);
  return Math.min(
    SEARCH.maxWindow,
    SEARCH.baseWindow + SEARCH.windowPerSecond * waitedSeconds,
  );
}

export function findMatch<T extends MatchableTicket>(
  tickets: T[],
  teamSize: number,
  now: number,
): [T[], T[]] | null {
  const ordered = tickets
    .filter((ticket) => ticket.userIds.length <= teamSize)
    .sort((a, b) => a.enqueuedAt - b.enqueuedAt);

  for (const anchor of ordered) {
    const window = searchWindow(anchor, now);
    const anchorMmr = averageMmr(anchor);
    const pool = ordered
      .filter(
        (ticket) =>
          ticket !== anchor &&
          Math.abs(averageMmr(ticket) - anchorMmr) <= window,
      )
      .slice(0, SEARCH.maxCandidates - 1);

    const teams = bestSplit(anchor, pool, teamSize);
    if (teams) return teams;
  }

  return null;
}

function bestSplit<T extends MatchableTicket>(
  anchor: T,
  pool: T[],
  teamSize: number,
): [T[], T[]] | null {
  let best: { teams: [T[], T[]]; gap: number } | null = null;

  const visit = (
    index: number,
    teamA: T[],
    teamB: T[],
    sizeA: number,
    sizeB: number,
  ) => {
    if (sizeA === teamSize && sizeB === teamSize) {
      const gap = Math.abs(totalMmr(teamA) - totalMmr(teamB));
      if (!best || gap < best.gap) best = { teams: [teamA, teamB], gap };
      return;
    }
    if (index === pool.length) return;

    const ticket = pool[index];
    const size = ticket.userIds.length;

    if (sizeA + size <= teamSize) {
      visit(index + 1, [...teamA, ticket], teamB, sizeA + size, sizeB);
    }
    if (sizeB + size <= teamSize) {
      visit(index + 1, teamA, [...teamB, ticket], sizeA, sizeB + size);
    }
    visit(index + 1, teamA, teamB, sizeA, sizeB);
  };

  visit(0, [anchor], [], anchor.userIds.length, 0);

  return (best as { teams: [T[], T[]] } | null)?.teams ?? null;
}
