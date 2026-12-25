import z from 'zod';

export const passwordRule = z
  .string()
  .min(8, 'At least 8 characters.')
  .max(128, 'At most 128 characters.');

export const confirmPasswordRule = z.string().min(1, 'Repeat the password.');

export const passwordsMatch = {
  message: 'Passwords do not match.',
  path: ['confirmPassword'],
};
