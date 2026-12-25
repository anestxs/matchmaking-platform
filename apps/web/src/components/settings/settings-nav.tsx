import { ProfileCard } from '@/components/settings/profile-card';
import { SettingsNavLink } from '@/components/settings/settings-nav-link';
import {
  SETTINGS_TABS,
  type SettingsTabId,
  settingsTabHref,
} from '@/components/settings/settings-tabs';
import { SignOutButton } from '@/components/settings/sign-out-button';
import { Card } from '@/components/ui/card';
import type { User } from '@/lib/auth-context';

type SettingsNavProps = {
  user: User;
  activeTab: SettingsTabId;
};

export function SettingsNav({ user, activeTab }: SettingsNavProps) {
  return (
    <aside className="flex flex-col gap-4">
      <ProfileCard user={user} />

      <Card
        as="nav"
        aria-label="Settings sections"
        className="flex gap-1 overflow-x-auto p-2 md:flex-col"
      >
        {SETTINGS_TABS.map(({ id, label, icon }) => (
          <SettingsNavLink
            key={id}
            href={settingsTabHref(id)}
            label={label}
            icon={icon}
            isActive={id === activeTab}
          />
        ))}

        <div aria-hidden className="mx-1 w-px shrink-0 bg-border md:my-1 md:h-px md:w-auto" />

        <SignOutButton />
      </Card>
    </aside>
  );
}
