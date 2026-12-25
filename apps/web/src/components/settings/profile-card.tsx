import { Avatar } from '@/components/ui/avatar';
import type { User } from '@/lib/auth-context';

const JOINED_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });

export function ProfileCard({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-2xl shadow-brand/10">
      <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} size="md" />

      <div className="min-w-0">
        <p className="truncate font-semibold">
          {user.nickname}
          <span className="text-muted">#{user.tag}</span>
        </p>
        <p className="text-xs text-muted">
          Joined {JOINED_FORMAT.format(new Date(user.createdAt))}
        </p>
      </div>
    </div>
  );
}
