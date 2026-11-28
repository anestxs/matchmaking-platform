import type { Metadata } from 'next';
import { SettingsView } from '@/components/settings/settings-view';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your Matchmaking Platform account, password and connected accounts.',
};

export default function SettingsPage() {
  return <SettingsView />;
}
