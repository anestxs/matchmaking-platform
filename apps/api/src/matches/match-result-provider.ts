export type MatchToResolve = { id: string; teamIds: string[] };

export abstract class MatchResultProvider {
  abstract winnerOf(match: MatchToResolve): Promise<string>;
}
