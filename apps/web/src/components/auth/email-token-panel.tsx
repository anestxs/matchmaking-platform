'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button, buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

type PanelState = 'missing' | 'idle' | 'submitting' | 'success' | 'error';

type PanelCopy = { title: string; body: string };

export type EmailTokenCopy = Record<Exclude<PanelState, 'submitting'>, PanelCopy> & {
  action: string;
  loadingLabel: string;
};

type EmailTokenPanelProps = {
  token: string | null;
  endpoint: string;
  copy: EmailTokenCopy;
};

export function EmailTokenPanel({ token, endpoint, copy }: EmailTokenPanelProps) {
  const { status, reloadUser } = useAuth();
  const [state, setState] = useState<PanelState>(token ? 'idle' : 'missing');
  const [errorBody, setErrorBody] = useState<string | null>(null);

  const { title, body } = copy[state === 'submitting' ? 'idle' : state];
  const isSignedIn = status === 'authenticated';

  async function submit() {
    if (!token) return;

    setState('submitting');

    try {
      await api<{ success: boolean; message: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status !== 429) {
        setErrorBody(cause.status === 409 ? cause.message : null);
        setState('error');
      } else {
        toast.error(errorMessage(cause));
        setState('idle');
      }
      return;
    }
    setState('success');

    if (isSignedIn) {
      await reloadUser().catch(() => undefined);
    }
  }

  return (
    <div aria-live="polite">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">{state === 'error' ? (errorBody ?? body) : body}</p>

      <div className="mt-7 flex flex-col">
        {state === 'idle' || state === 'submitting' ? (
          <Button
            type="button"
            onClick={submit}
            loading={state === 'submitting'}
            loadingLabel={copy.loadingLabel}
          >
            {copy.action}
          </Button>
        ) : state === 'success' ? (
          <Link href={isSignedIn ? '/' : '/login'} className={buttonClasses('primary')}>
            {isSignedIn ? 'Continue' : 'Sign in'}
          </Link>
        ) : (
          <Link href="/" className={buttonClasses('secondary')}>
            Back to home
          </Link>
        )}
      </div>
    </div>
  );
}
