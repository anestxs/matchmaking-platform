import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import type { User } from '@/lib/auth-context';

const JOINED_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });

export function ProfileCard({ user }: { user: User }) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} size="md" />

      <div className="min-w-0">
        <p className="truncate font-semibold">
          <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
            {user.nickname}
          </span>
          <span className="text-muted">#{user.tag}</span>
        </p>
        <p className="text-xs text-muted">
          Joined {JOINED_FORMAT.format(new Date(user.createdAt))}
        </p>
      </div>
    </Card>
  );
}
