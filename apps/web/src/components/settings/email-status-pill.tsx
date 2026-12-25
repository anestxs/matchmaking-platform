import clsx from 'clsx';
import { Pill } from '@/components/ui/pill';

export function EmailStatusPill({ isVerified }: { isVerified: boolean }) {
  return (
    <Pill>
      <span
        aria-hidden
        className={clsx('size-1.5 rounded-full', isVerified ? 'bg-success' : 'bg-muted')}
      />
      {isVerified ? 'Verified' : 'Not verified'}
    </Pill>
  );
}
