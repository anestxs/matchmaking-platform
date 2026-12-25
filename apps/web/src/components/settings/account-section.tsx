'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { EmailStatusPill } from '@/components/settings/email-status-pill';
import { SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { InfoTile } from '@/components/ui/info-tile';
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
      description="How other players find you, and the email used for sign-in and recovery."
    >
      <dl className="grid gap-3 sm:grid-cols-2">
        <InfoTile label="Player ID">
          {user.nickname}
          <span className="text-muted">#{user.tag}</span>
        </InfoTile>

        <InfoTile label="Display name">{user.displayName ?? user.nickname}</InfoTile>

        <InfoTile label="Email" className="sm:col-span-2">
          {user.email ? (
            <span className="flex flex-wrap items-center gap-2">
              {user.email}
              <EmailStatusPill isVerified={Boolean(user.emailVerifiedAt)} />
            </span>
          ) : (
            <span className="font-normal text-muted">Not set</span>
          )}
        </InfoTile>
      </dl>

      {needsVerification ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">Verify your email to use it for sign-in and password recovery.</p>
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
    </SettingsSection>
  );
}
