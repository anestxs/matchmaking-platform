export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export function avatarFileError(file: File): string | null {
  if (!AVATAR_TYPES.includes(file.type)) {
    return 'Use a PNG, JPEG, WebP or GIF image.';
  }

  if (file.size > AVATAR_MAX_BYTES) {
    return 'The image must be 5 MB or smaller.';
  }

  return null;
}
