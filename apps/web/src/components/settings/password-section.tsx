import { ChangePasswordForm } from '@/components/settings/change-password-form';
import { SetPasswordForm } from '@/components/settings/set-password-form';
import { SettingsSection } from '@/components/settings/settings-section';
import type { User } from '@/lib/auth-context';

export function PasswordSection({ user }: { user: User }) {
  return (
    <SettingsSection
      title="Security"
      description={
        user.hasPassword
          ? 'Change the password you use to sign in. Your other devices will be signed out.'
          : 'You sign in with Discord. Add a password to also sign in with your email or nickname#tag.'
      }
    >
      {user.hasPassword ? <ChangePasswordForm user={user} /> : <SetPasswordForm user={user} />}
    </SettingsSection>
  );
}
