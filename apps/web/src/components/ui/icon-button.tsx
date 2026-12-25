import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

type Tone = 'neutral' | 'brand' | 'danger';

const TONES: Record<Tone, string> = {
  neutral: 'hover:text-foreground',
  brand: 'hover:border-brand hover:text-brand',
  danger: 'hover:border-danger hover:text-danger',
};

const SIZES = {
  sm: 'size-8 rounded-lg',
  md: 'size-10 rounded-xl',
};

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'aria-label'> & {
  label: string;
  tone?: Tone;
  size?: keyof typeof SIZES;
};

export function IconButton({
  label,
  tone = 'neutral',
  size = 'sm',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'relative inline-flex shrink-0 cursor-pointer items-center justify-center border border-border bg-surface text-muted transition-colors',
        SIZES[size],
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:cursor-not-allowed disabled:opacity-50',
        TONES[tone],
      )}
      {...props}
    >
      {children}
    </button>
  );
}
