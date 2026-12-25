'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';
import { useAuth, type User } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';
import { nicknameRule, tagRule } from '@/lib/profile-rules';

const ProfileSchema = z.object({
  nickname: nicknameRule,
  tag: tagRule,
});

type ProfileValues = z.infer<typeof ProfileSchema>;

function editableNickname(user: User) {
  return user.displayName?.toLowerCase() === user.nickname ? user.displayName : user.nickname;
}

export function ProfileForm({ user }: { user: User }) {
  const { reloadUser } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(ProfileSchema),
    mode: 'onTouched',
    defaultValues: { nickname: editableNickname(user), tag: user.tag },
  });

  async function onSubmit(values: ProfileValues) {
    try {
      await api<User>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(values),
      });
      reset(values);
      await reloadUser();
      toast.success('Profile updated.');
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <TextField
          label="Nickname"
          autoComplete="off"
          hint="Letters, digits and underscore."
          maxLength={20}
          error={errors.nickname?.message}
          {...register('nickname')}
        />

        <TextField
          label="Tag"
          inputMode="numeric"
          autoComplete="off"
          hint="Four digits."
          maxLength={4}
          error={errors.tag?.message}
          {...register('tag')}
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={!isDirty}
          loading={isSubmitting}
          loadingLabel="Saving profile"
        >
          Save changes
        </Button>
      </div>
    </form>
  );
}
