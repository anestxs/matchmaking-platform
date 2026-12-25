import type { HTMLAttributes } from 'react';
import clsx from 'clsx';

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'aside' | 'nav';
};

export function Card({ as: Tag = 'div', className, children, ...props }: CardProps) {
  return (
    <Tag
      className={clsx(
        'relative rounded-2xl border border-border bg-surface shadow-2xl shadow-brand/10',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 -top-px h-px bg-[linear-gradient(90deg,transparent,var(--color-brand)_25%,var(--color-accent)_75%,transparent)]"
      />
      {children}
    </Tag>
  );
}
