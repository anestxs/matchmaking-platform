import { Prisma } from '@matchmaking/db';

export const PUBLIC_USER_INCLUDE = {
  oauthAccounts: { select: { provider: true } },
} satisfies Prisma.UserInclude;

type UserWithAccounts = Prisma.UserGetPayload<{
  include: typeof PUBLIC_USER_INCLUDE;
}>;

export function toPublicUser({
  passwordHash,
  oauthAccounts,
  ...profile
}: UserWithAccounts) {
  return {
    ...profile,
    hasPassword: !!passwordHash,
    providers: oauthAccounts.map((account) => account.provider),
  };
}
