import z from 'zod';

export const nicknameRule = z
  .string()
  .min(3, 'At least 3 characters.')
  .max(20, 'At most 20 characters.')
  .regex(/^[A-Za-z0-9_]+$/, 'Letters, digits and underscore only.');

export const tagRule = z.string().regex(/^\d{4}$/, 'Exactly four digits.');
