import { DiscordConnection } from '@/components/settings/discord-connection';
import { SettingsSection } from '@/components/settings/settings-section';
import type { User } from '@/lib/auth-context';

export function ConnectionsSection({ user }: { user: User }) {
  return (
    <SettingsSection
      title="Connections"
      description="Accounts you can use to sign in with one click."
    >
      <DiscordConnection user={user} />
    </SettingsSection>
  );
}
