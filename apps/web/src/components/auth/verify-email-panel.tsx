import { type EmailTokenCopy, EmailTokenPanel } from '@/components/auth/email-token-panel';

const COPY: EmailTokenCopy = {
  missing: {
    title: 'Link incomplete',
    body: 'This page needs the full link from your email. Open the email again and use the button inside it.',
  },
  idle: {
    title: 'Confirm your email',
    body: 'Press the button below to finish verifying your email address.',
  },
  success: {
    title: 'Email verified',
    body: 'Your email address is confirmed. You can now use it to sign in.',
  },
  error: {
    title: 'Link not valid',
    body: 'This link has expired or was already used. Request a new one from your account settings.',
  },
  action: 'Verify email',
  loadingLabel: 'Verifying email',
};

export function VerifyEmailPanel({ token }: { token: string | null }) {
  return <EmailTokenPanel token={token} endpoint="/auth/email/verify" copy={COPY} />;
}
