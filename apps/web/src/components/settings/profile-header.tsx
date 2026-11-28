import clsx from 'clsx';
import DiscordIcon from '@/assets/icons/discord.svg';
import { Avatar } from '@/components/ui/avatar';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';

const JOINED_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });

export function ProfileHeader({ user }: { user: User }) {
  const isVerified = Boolean(user.emailVerifiedAt);

  return (
    <header className="flex flex-col items-center gap-4 text-center">
      <Avatar name={user.displayName ?? user.nickname} size="lg" />

      <div>
        <p className="text-sm font-medium text-muted">Account settings</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-tight break-all">
          <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
            {user.nickname}
          </span>
          <span className="text-muted">#{user.tag}</span>
        </h1>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {user.email ? (
          <Pill>
            <span
              aria-hidden
              className={clsx('size-1.5 rounded-full', isVerified ? 'bg-success' : 'bg-muted')}
            />
            {isVerified ? 'Email verified' : 'Email not verified'}
          </Pill>
        ) : null}

        {user.providers.includes('DISCORD') ? (
          <Pill>
            <DiscordIcon aria-hidden className="size-3.5 text-discord" />
            Discord connected
          </Pill>
        ) : null}

        <Pill>Joined {JOINED_FORMAT.format(new Date(user.createdAt))}</Pill>
      </div>
    </header>
  );
}
