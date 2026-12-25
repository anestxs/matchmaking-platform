'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { AccountUsernameInput } from '@/components/settings/account-username-input';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { type User, useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';
import { confirmPasswordRule, passwordRule, passwordsMatch } from '@/lib/password-rule';

const SetPasswordSchema = z
  .object({
    password: passwordRule,
    confirmPassword: confirmPasswordRule,
  })
  .refine((values) => values.password === values.confirmPassword, passwordsMatch);

type SetPasswordValues = z.infer<typeof SetPasswordSchema>;

export function SetPasswordForm({ user }: { user: User }) {
  const { reloadUser } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SetPasswordValues>({
    resolver: zodResolver(SetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function onSubmit({ password }: SetPasswordValues) {
    try {
      await api<{ success: boolean }>('/auth/password', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      await reloadUser();
      toast.success('Password set. You can now sign in with it.');
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <AccountUsernameInput user={user} />

      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        placeholder="Create a password"
        hint="At least 8 characters."
        maxLength={128}
        error={errors.password?.message}
        {...register('password')}
      />

      <TextField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat the password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting} loadingLabel="Setting password">
          Set password
        </Button>
      </div>
    </form>
  );
}
