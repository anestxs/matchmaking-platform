import { ApiError } from '@/lib/api';

export function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.status === 429 ? 'Too many requests. Wait a minute and try again.' : cause.message;
  }

  return 'Could not reach the server. Try again.';
}
