'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { Button } from '@/components/ui/button';
import { Collapse } from '@/components/ui/collapse';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import type { User } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

const ChangeEmailSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string(),
});

type ChangeEmailValues = z.infer<typeof ChangeEmailSchema>;

export function ChangeEmailForm({ user }: { user: User }) {
  const [isOpen, setIsOpen] = useState(false);
  const actionLabel = user.email ? 'Change email' : 'Add email';

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ChangeEmailValues>({
    resolver: zodResolver(ChangeEmailSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (isOpen) {
      setFocus('email');
    }
  }, [isOpen, setFocus]);

  function close() {
    reset();
    setIsOpen(false);
  }

  async function onSubmit({ email, password }: ChangeEmailValues) {
    if (user.hasPassword && !password) {
      setError('password', { message: 'Enter your password.' });
      return;
    }

    try {
      await api<{ success: boolean }>('/auth/email/change', {
        method: 'POST',
        body: JSON.stringify(user.hasPassword ? { email, password } : { email }),
      });
    } catch (cause) {
      toast.error(errorMessage(cause));
      return;
    }

    toast.success(`We sent a confirmation link to ${email}.`);
    close();
  }

  return (
    <div>
      <Collapse open={!isOpen}>
        <div className="flex justify-end">
          <Button type="button" variant="secondary" onClick={() => setIsOpen(true)}>
            {actionLabel}
          </Button>
        </div>
      </Collapse>

      <Collapse open={isOpen}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <TextField
            label="New email"
            type="email"
            autoComplete="email"
            hint={
              user.email
                ? 'Your current email keeps working until you confirm the new one.'
                : 'We will send a confirmation link to this address.'
            }
            error={errors.email?.message}
            {...register('email')}
          />

          {user.hasPassword ? (
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
          ) : null}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={close} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting} loadingLabel="Sending confirmation link">
              Send confirmation link
            </Button>
          </div>
        </form>
      </Collapse>
    </div>
  );
}
