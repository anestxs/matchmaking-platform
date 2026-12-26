'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { clsx } from 'clsx';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import DiscordIcon from '@/assets/icons/discord.svg';
import { Button, buttonClasses } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { type Session, useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

const DISCORD_ERROR_TOAST_ID = 'discord-login-error';

const DISCORD_ERRORS: Record<string, string> = {
  discord_email_taken:
    'The email on your Discord account already belongs to another account. Sign in with your password, then connect Discord in settings.',
  discord_email_missing:
    'Your Discord account has no verified email. Add one in Discord, then try again.',
  discord_failed: 'Discord sign-in did not finish. Try again.',
  discord_state_mismatch: 'Discord sign-in could not be verified. Start it again from this page.',
};

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or nickname#tag.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

type LoginFormProps = { errorCode: string | null };

export function LoginForm({ errorCode }: LoginFormProps) {
  const discordError = errorCode ? DISCORD_ERRORS[errorCode] : undefined;

  const router = useRouter();
  const { signIn, status } = useAuth();

  useEffect(() => {
    if (!discordError) return;

    toast.error(discordError, { id: DISCORD_ERROR_TOAST_ID, duration: 8000 });
    router.replace('/login');
  }, [discordError, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { identifier: '', password: '' },
  });

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/');
    }
  }, [status, router]);

  async function onSubmit(values: LoginValues) {
    try {
      const session = await api<Session>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      signIn(session);
      router.replace('/');
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  }

  if (status !== 'anonymous') {
    return (
      <div className="flex justify-center py-10">
        <Loader size={36} label="Checking your session" />
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm text-muted">
        Use your email address, or your nickname together with its tag.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 flex flex-col gap-4">
        <TextField
          label="Email or nickname#tag"
          autoComplete="username"
          placeholder="you@example.com or player#1234"
          error={errors.identifier?.message}
          {...register('identifier')}
        />

        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register('password')}
        />

        <Link
          href="/forgot-password"
          className="-mt-2 self-end text-sm font-medium text-brand hover:text-brand-hover"
        >
          Forgot password?
        </Link>

        <Button type="submit" loading={isSubmitting} loadingLabel="Signing in">
          Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <a
        href={`${process.env.NEXT_PUBLIC_API_URL}/auth/discord`}
        className={clsx(buttonClasses('secondary'), 'w-full')}
      >
        <DiscordIcon className="size-5 text-discord" aria-hidden />
        Continue with Discord
      </a>

      <p className="mt-6 text-center text-sm text-muted">
        No account yet?{' '}
        <Link href="/register" className="font-medium text-brand hover:text-brand-hover">
          Create one
        </Link>
      </p>
    </>
  );
}
