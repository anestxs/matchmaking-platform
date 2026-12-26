import { BracketMatchCard } from '@/components/tournaments/bracket-match-card';
import { roundTitle, type Tournament } from '@/lib/tournaments';

type TournamentBracketProps = {
  tournament: Tournament;
  userId: string;
};

export function TournamentBracket({ tournament, userId }: TournamentBracketProps) {
  const rounds = tournament.bracket.length;
  const yourTeamId =
    tournament.teams.find((team) => team.members.some((member) => member.user.id === userId))?.id ??
    null;

  return (
    <section aria-label="Bracket" className="overflow-x-auto">
      <div
        className="grid min-w-max gap-4"
        style={{ gridTemplateColumns: `repeat(${rounds}, minmax(11rem, 1fr))` }}
      >
        {tournament.bracket.map((matches, index) => (
          <div key={index} className="flex flex-col">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">
              {roundTitle(index + 1, rounds)}
            </p>
            <ol className="mt-2 flex flex-1 flex-col justify-around gap-3">
              {matches.map((match) => (
                <li key={match.id ?? `${match.round}-${match.slot}`}>
                  <BracketMatchCard match={match} yourTeamId={yourTeamId} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
