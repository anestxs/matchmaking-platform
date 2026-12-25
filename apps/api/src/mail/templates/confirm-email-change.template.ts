import { type MailTemplate, renderEmail } from './layout';

export const confirmEmailChangeTemplate = (url: string): MailTemplate => ({
  subject: 'Confirm your new email address',
  ...renderEmail({
    preheader: 'Confirm this address to start using it on your account.',
    heading: 'Confirm your new email',
    body: 'Someone asked to use this address for a Matchmaking Platform account. Confirm it to finish the change.',
    action: { label: 'Confirm email', url },
    note: 'This link expires in 24 hours. If you did not ask for this, you can ignore this email and nothing will change.',
  }),
});
