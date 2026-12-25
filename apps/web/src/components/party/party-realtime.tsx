'use client';

import { PartyInviteToasts } from '@/components/party/party-invite-toasts';
import { useAuth } from '@/lib/auth-context';

export function PartyRealtime() {
  const { user } = useAuth();

  return user ? <PartyInviteToasts key={user.id} user={user} /> : null;
}
