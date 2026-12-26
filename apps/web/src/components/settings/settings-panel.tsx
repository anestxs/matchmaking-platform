import { AccountSection } from '@/components/settings/account-section';
import { ConnectionsSection } from '@/components/settings/connections-section';
import { DeleteAccountSection } from '@/components/settings/delete-account-section';
import { PasswordSection } from '@/components/settings/password-section';
import { SessionsSection } from '@/components/settings/sessions-section';
import type { SettingsTabId } from '@/components/settings/settings-tabs';
import type { User } from '@/lib/auth-context';

type SettingsPanelProps = {
  tab: SettingsTabId;
  user: User;
};

export function SettingsPanel({ tab, user }: SettingsPanelProps) {
  switch (tab) {
    case 'account':
      return (
        <div className="flex flex-col gap-6">
          <AccountSection user={user} />
          <DeleteAccountSection user={user} />
        </div>
      );
    case 'security':
      return (
        <div className="flex flex-col gap-6">
          <PasswordSection user={user} />
          <SessionsSection user={user} />
        </div>
      );
    case 'connections':
      return <ConnectionsSection user={user} />;
  }
}
