import { type EmailTokenCopy, EmailTokenPanel } from '@/components/auth/email-token-panel';

const COPY: EmailTokenCopy = {
  missing: {
    title: 'Link incomplete',
    body: 'This page needs the full link from your email. Open the email again and use the button inside it.',
  },
  idle: {
    title: 'Confirm your new email',
    body: 'Press the button below to start using this address on your account.',
  },
  success: {
    title: 'Email changed',
    body: 'Your new email address is confirmed. Use it from now on to sign in and recover your account.',
  },
  error: {
    title: 'Link not valid',
    body: 'This link has expired or was already used. Start the change again from your account settings.',
  },
  action: 'Confirm email',
  loadingLabel: 'Confirming email',
};

export function ConfirmEmailChangePanel({ token }: { token: string | null }) {
  return <EmailTokenPanel token={token} endpoint="/auth/email/change/confirm" copy={COPY} />;
}
