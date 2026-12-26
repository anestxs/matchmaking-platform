import { FriendsDock } from '@/components/friends/friends-dock';
import { DashboardMain } from '@/components/home/dashboard-main';
import { ProfileChip } from '@/components/home/profile-chip';
import { PlayerProfileProvider } from '@/components/profile/player-profile-context';
import { StatsDock } from '@/components/stats/stats-dock';
import type { User } from '@/lib/auth-context';

export function Dashboard({ user }: { user: User }) {
  return (
    <PlayerProfileProvider>
      <ProfileChip user={user} />

      <section className="relative mx-auto flex w-full max-w-3xl animate-rise-in flex-col gap-10 px-6 pt-20 pb-24 sm:pt-28 motion-reduce:animate-none">
        <h1 className="sr-only">Home</h1>
        <DashboardMain user={user} />
      </section>

      <StatsDock userId={user.id} />
      <FriendsDock user={user} />
    </PlayerProfileProvider>
  );
}
