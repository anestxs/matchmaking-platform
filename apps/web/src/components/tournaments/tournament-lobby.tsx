'use client';

import { useState } from 'react';
import { InviteFriendsList } from '@/components/tournaments/invite-friends-list';
import { InviteToTournamentForm } from '@/components/tournaments/invite-to-tournament-form';
import { TeamCard } from '@/components/tournaments/team-card';
import { TournamentHeader } from '@/components/tournaments/tournament-header';
import { TournamentLobbyActions } from '@/components/tournaments/tournament-lobby-actions';
import { TournamentSpectators } from '@/components/tournaments/tournament-spectators';
import type { FriendUser } from '@/lib/friends';
import type { Tournament } from '@/lib/tournaments';

type TournamentLobbyProps = {
  userId: string;
  tournament: Tournament;
};

export function TournamentLobby({ userId, tournament }: TournamentLobbyProps) {
  const [moving, setMoving] = useState<FriendUser | null>(null);
  const isCreator = tournament.creatorId === userId;

  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <TournamentHeader tournament={tournament} />

      <div className="grid gap-3 sm:grid-cols-2">
        {tournament.teams.map((team) => (
          <TeamCard
            key={team.number}
            viewerId={userId}
            tournament={tournament}
            team={team}
            editable
            moving={moving}
            onMove={setMoving}
          />
        ))}
      </div>

      <TournamentSpectators viewerId={userId} tournament={tournament} />

      {isCreator ? (
        <div className="flex flex-col gap-4 border-t border-border pt-5">
          <InviteToTournamentForm userId={userId} tournamentId={tournament.id} />
          <InviteFriendsList userId={userId} tournament={tournament} />
        </div>
      ) : null}

      <TournamentLobbyActions userId={userId} tournament={tournament} />
    </div>
  );
}
