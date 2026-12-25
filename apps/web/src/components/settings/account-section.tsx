'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { AvatarForm } from '@/components/settings/avatar-form';
import { ChangeEmailForm } from '@/components/settings/change-email-form';
import { ProfileForm } from '@/components/settings/profile-form';
import { SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { InfoTile } from '@/components/ui/info-tile';
import { StatusBadge } from '@/components/ui/status-badge';
import { api } from '@/lib/api';
import type { User } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

export function AccountSection({ user }: { user: User }) {
  const [isSending, setIsSending] = useState(false);
  const needsVerification = Boolean(user.email) && !user.emailVerifiedAt;

  async function sendVerificationEmail() {
    setIsSending(true);

    try {
      await api<{ success: boolean; message: string }>('/auth/email/verify/request', {
        method: 'POST',
      });
      toast.success(`Verification email sent to ${user.email}.`);
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <SettingsSection
      title="Account"
      description="How other players see you, and the email used for sign-in and recovery."
    >
      <div className="flex flex-col gap-6">
        <AvatarForm user={user} />
        <ProfileForm user={user} />
        <dl>
          <InfoTile label="Email">
            {user.email ? (
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                {user.email}
                <StatusBadge variant={user.emailVerifiedAt ? 'solid' : 'outline'}>
                  {user.emailVerifiedAt ? 'Verified' : 'Not verified'}
                </StatusBadge>
              </span>
            ) : (
              <span className="font-normal text-muted">Not set</span>
            )}
          </InfoTile>
        </dl>
        {needsVerification ? (
          <div className="flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              Verify your email to use it for sign-in and password recovery.
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={sendVerificationEmail}
              loading={isSending}
              loadingLabel="Sending email"
            >
              Send verification email
            </Button>
          </div>
        ) : null}
        <ChangeEmailForm user={user} />
      </div>
    </SettingsSection>
  );
}
