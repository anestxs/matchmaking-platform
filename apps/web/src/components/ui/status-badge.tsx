import type { ReactNode } from 'react';
import clsx from 'clsx';

type Variant = 'solid' | 'outline';

const VARIANTS: Record<Variant, string> = {
  solid: 'bg-linear-to-r from-brand to-accent text-brand-foreground',
  outline: clsx(
    'text-brand',
    'before:absolute before:inset-0 before:rounded-full before:bg-linear-to-r before:from-brand before:to-accent before:p-px',
    'before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]',
  ),
};

type StatusBadgeProps = {
  variant?: Variant;
  children: ReactNode;
};

export function StatusBadge({ variant = 'solid', children }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        'relative inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        VARIANTS[variant],
      )}
    >
      {children}
    </span>
  );
}
