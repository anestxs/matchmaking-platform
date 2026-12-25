'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { AccountUsernameInput } from '@/components/settings/account-username-input';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import type { User } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';
import { confirmPasswordRule, passwordRule, passwordsMatch } from '@/lib/password-rule';

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: passwordRule,
    confirmPassword: confirmPasswordRule,
  })
  .refine((values) => values.newPassword === values.confirmPassword, passwordsMatch);

type ChangePasswordValues = z.infer<typeof ChangePasswordSchema>;

export function ChangePasswordForm({ user }: { user: User }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(ChangePasswordSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onSubmit({ currentPassword, newPassword }: ChangePasswordValues) {
    try {
      await api<{ success: boolean }>('/auth/password/change', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      reset();
      toast.success('Password changed. You were signed out on your other devices.');
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <AccountUsernameInput user={user} />

      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        placeholder="Your current password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          hint="At least 8 characters."
          maxLength={128}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />

        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat the password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting} loadingLabel="Changing password">
          Change password
        </Button>
      </div>
    </form>
  );
}
