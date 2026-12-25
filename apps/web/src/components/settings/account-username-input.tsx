import type { User } from '@/lib/auth-context';

export function AccountUsernameInput({ user }: { user: User }) {
  return (
    <input
      type="text"
      name="username"
      autoComplete="username"
      value={user.email ?? `${user.nickname}#${user.tag}`}
      readOnly
      hidden
    />
  );
}
