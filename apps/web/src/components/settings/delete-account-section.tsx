'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { Collapse } from '@/components/ui/collapse';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { type User, useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

const DeleteAccountSchema = z.object({
  secret: z.string().trim().min(1, 'This field is required.'),
});

type DeleteAccountValues = z.infer<typeof DeleteAccountSchema>;

export function DeleteAccountSection({ user }: { user: User }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [isConfirming, setIsConfirming] = useState(false);
  const playerId = `${user.nickname}#${user.tag}`;

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountValues>({
    resolver: zodResolver(DeleteAccountSchema),
    mode: 'onTouched',
    defaultValues: { secret: '' },
  });

  useEffect(() => {
    if (isConfirming) {
      setFocus('secret');
    }
  }, [isConfirming, setFocus]);

  function cancel() {
    reset();
    setIsConfirming(false);
  }

  async function onSubmit({ secret }: DeleteAccountValues) {
    try {
      await api<{ success: boolean }>('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify(user.hasPassword ? { password: secret } : { confirmation: secret }),
      });
    } catch (cause) {
      toast.error(errorMessage(cause));
      return;
    }

    toast.success('Your account was deleted.');
    router.replace('/');
    await signOut().catch(() => undefined);
  }

  return (
    <SettingsSection
      title="Delete account"
      description="This permanently removes your profile, friends and parties. Match history stays, without your name."
    >
      <Collapse open={!isConfirming}>
        <div className="flex justify-end">
          <Button type="button" variant="danger" onClick={() => setIsConfirming(true)}>
            Delete account
          </Button>
        </div>
      </Collapse>

      <Collapse open={isConfirming}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <TextField
            label={user.hasPassword ? 'Password' : `Type ${playerId} to confirm`}
            type={user.hasPassword ? 'password' : 'text'}
            autoComplete={user.hasPassword ? 'current-password' : 'off'}
            placeholder={user.hasPassword ? 'Your password' : playerId}
            error={errors.secret?.message}
            {...register('secret')}
          />

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={cancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={isSubmitting}
              loadingLabel="Deleting account"
            >
              Delete permanently
            </Button>
          </div>
        </form>
      </Collapse>
    </SettingsSection>
  );
}
