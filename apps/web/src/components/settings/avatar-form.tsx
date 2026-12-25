'use client';

import { type ChangeEvent, useRef, useState } from 'react';
import type { Area } from 'react-easy-crop';
import { toast } from 'sonner';
import { AvatarCropDialog } from '@/components/settings/avatar-crop-dialog';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { type User, useAuth } from '@/lib/auth-context';
import { AVATAR_TYPES, avatarFileError } from '@/lib/avatar-rules';
import { cropImage } from '@/lib/crop-image';
import { errorMessage } from '@/lib/error-message';

type PendingAction = 'upload' | 'remove' | null;

export function AvatarForm({ user }: { user: User }) {
  const { reloadUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  async function request(action: Exclude<PendingAction, null>, init: RequestInit) {
    setPending(action);

    try {
      await api<User>('/users/me/avatar', init);
      await reloadUser();
      toast.success(action === 'upload' ? 'Avatar updated.' : 'Avatar removed.');
      return true;
    } catch (cause) {
      toast.error(errorMessage(cause));
      return false;
    } finally {
      setPending(null);
    }
  }

  function closeCrop() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    const error = avatarFileError(file);

    if (error) {
      toast.error(error);
      return;
    }

    setCropSrc(URL.createObjectURL(file));
  }

  async function saveCrop(area: Area) {
    if (!cropSrc) return;

    let image: Blob;

    try {
      image = await cropImage(cropSrc, area);
    } catch {
      toast.error('Could not prepare this image. Try another file.');
      return;
    }

    const body = new FormData();
    body.append('avatar', image, image.type === 'image/webp' ? 'avatar.webp' : 'avatar.png');

    if (await request('upload', { method: 'POST', body })) {
      closeCrop();
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
      <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} size="lg" />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            disabled={pending !== null}
          >
            {user.avatarUrl ? 'Change avatar' : 'Upload avatar'}
          </Button>

          {user.avatarUrl ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => void request('remove', { method: 'DELETE' })}
              disabled={pending !== null}
              loading={pending === 'remove'}
              loadingLabel="Removing avatar"
            >
              Remove
            </Button>
          ) : null}
        </div>

        <p className="text-xs text-muted">PNG, JPEG, WebP or GIF, up to 5 MB.</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_TYPES.join(',')}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={onFileChange}
      />

      {cropSrc ? (
        <AvatarCropDialog
          key={cropSrc}
          src={cropSrc}
          isSaving={pending === 'upload'}
          onCancel={closeCrop}
          onSave={(area) => void saveCrop(area)}
        />
      ) : null}
    </div>
  );
}
