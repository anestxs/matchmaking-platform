import LinkIcon from '@/assets/icons/link.svg';
import LockIcon from '@/assets/icons/lock.svg';
import UserIcon from '@/assets/icons/user.svg';

export const SETTINGS_TABS = [
  { id: 'account', label: 'Account', icon: UserIcon },
  { id: 'security', label: 'Security', icon: LockIcon },
  { id: 'connections', label: 'Connections', icon: LinkIcon },
] as const;

export type SettingsTabId = (typeof SETTINGS_TABS)[number]['id'];

export function toSettingsTab(value: string | null): SettingsTabId {
  return SETTINGS_TABS.find((tab) => tab.id === value)?.id ?? 'account';
}

export function settingsTabHref(tab: SettingsTabId) {
  return tab === 'account' ? '/settings' : `/settings?tab=${tab}`;
}
