'use client';

import { useId, useState } from 'react';
import clsx from 'clsx';
import ChevronDownIcon from '@/assets/icons/chevron-down.svg';
import { MatchTeamList } from '@/components/matchmaking/match-team-list';
import { Collapse } from '@/components/ui/collapse';
import { StatusBadge } from '@/components/ui/status-badge';
import { type Match, outcomeFor, teamOf } from '@/lib/matchmaking';
import { modeLabel } from '@/lib/party';

const DATE_FORMAT = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

type MatchHistoryRowProps = {
  match: Match;
  userId: string;
  viewerId: string;
  teamTitle: string;
};

export function MatchHistoryRow({ match, userId, viewerId, teamTitle }: MatchHistoryRowProps) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();

  const outcome = outcomeFor(match, userId);
  const yourTeam = teamOf(match, userId) ?? match.teams[0];
  const opponents = match.teams.find((team) => team.id !== yourTeam.id);
  const change = outcome?.mmrAfter == null ? null : outcome.mmrAfter - outcome.mmrBefore;

  return (
    <li className="rounded-xl border border-border bg-background">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="flex w-12 shrink-0">
          <StatusBadge variant={outcome?.won ? 'solid' : 'outline'}>
            {outcome?.won ? 'Win' : 'Loss'}
          </StatusBadge>
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{modeLabel(match.mode)}</p>
          <p className="text-xs text-muted">
            {DATE_FORMAT.format(new Date(match.finishedAt ?? match.createdAt))}
          </p>
        </div>

        {change === null ? null : (
          <span
            className={clsx(
              'text-sm font-semibold tabular-nums',
              change >= 0 ? 'text-success' : 'text-danger',
            )}
          >
            {change >= 0 ? `+${change}` : `−${Math.abs(change)}`}
          </span>
        )}

        <ChevronDownIcon
          aria-hidden
          className={clsx(
            'size-4 shrink-0 text-muted transition-transform duration-300 motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>

      <Collapse open={open} bleed={false}>
        <div id={detailsId} className="grid gap-3 px-3 pt-1 pb-3">
          <MatchTeamList title={teamTitle} team={yourTeam} userId={viewerId} />
          {opponents ? (
            <MatchTeamList title="Opponents" team={opponents} userId={viewerId} />
          ) : null}
        </div>
      </Collapse>
    </li>
  );
}
