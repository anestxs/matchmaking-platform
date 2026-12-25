import type { Metadata } from 'next';
import { ConfirmEmailChangePanel } from '@/components/auth/confirm-email-change-panel';

export const metadata: Metadata = {
  title: 'Confirm new email',
  description: 'Confirm the new email address on your Matchmaking Platform account.',
  referrer: 'no-referrer',
};

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;

  return <ConfirmEmailChangePanel token={typeof token === 'string' ? token : null} />;
}
