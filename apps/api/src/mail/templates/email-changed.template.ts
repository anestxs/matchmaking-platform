import { type MailTemplate, renderEmail } from './layout';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');

  return `${local.slice(0, 1)}***@${domain}`;
}

export const emailChangedTemplate = (newEmail: string): MailTemplate => ({
  subject: 'Your email address was changed',
  ...renderEmail({
    preheader: 'The email on your account was just changed.',
    heading: 'Your email was changed',
    body: `The email on your Matchmaking Platform account was changed to ${maskEmail(newEmail)}. This address will no longer receive sign-in or recovery emails.`,
    note: 'If you made this change, you do not need to do anything. If you did not, someone else may have access to your account – contact our support team right away.',
  }),
});
