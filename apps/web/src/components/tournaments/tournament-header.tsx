import { EntryCodeButton } from '@/components/tournaments/entry-code-button';
import { Pill } from '@/components/ui/pill';
import { modeLabel } from '@/lib/party';
import type { Tournament } from '@/lib/tournaments';

const STATUS_TEXT: Record<Tournament['status'], string> = {
  REGISTRATION: 'Pick a team. The creator builds the bracket once every team is full.',
  ONGOING: 'The bracket is set. Winners move on until one team is left.',
  COMPLETED: 'The tournament is over.',
  CANCELLED: 'The tournament was cancelled.',
};

export function TournamentHeader({ tournament }: { tournament: Tournament }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">Tournament</p>
        <h2 className="truncate text-lg font-semibold tracking-tight">{tournament.name}</h2>
        <p className="text-sm text-muted">{STATUS_TEXT[tournament.status]}</p>
      </div>

      <div className="flex items-center gap-2">
        {tournament.status === 'REGISTRATION' ? (
          <EntryCodeButton code={tournament.entryCode} />
        ) : null}
        <Pill>{modeLabel(tournament.mode)}</Pill>
      </div>
    </div>
  );
}
