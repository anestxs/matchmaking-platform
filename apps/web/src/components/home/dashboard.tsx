import { FriendsDock } from '@/components/friends/friends-dock';
import { FriendsDrawerProvider } from '@/components/friends/friends-drawer-context';
import { MatchmakingCard } from '@/components/matchmaking/matchmaking-card';
import { PartyCard } from '@/components/party/party-card';
import { Avatar } from '@/components/ui/avatar';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';

export function Dashboard({ user }: { user: User }) {
  const name = user.displayName ?? user.nickname;

  return (
    <FriendsDrawerProvider>
      <section className="relative mx-auto flex w-full max-w-3xl animate-rise-in flex-col items-center gap-10 px-6 py-24 text-center motion-reduce:animate-none">
        <div className="flex flex-col items-center gap-4">
          <Avatar name={name} src={user.avatarUrl} size="lg" />

          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Welcome back,{' '}
            <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
              {name}
            </span>
          </h1>

          <Pill>
            {user.nickname}
            <span className="-ml-2">#{user.tag}</span>
          </Pill>
        </div>

        <PartyCard user={user} />

        <MatchmakingCard user={user} />
      </section>

      <FriendsDock user={user} />
    </FriendsDrawerProvider>
  );
}
