import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';
import { Loader } from '@/components/ui/loader';

type Variant = 'primary' | 'secondary' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-brand-foreground shadow-lg shadow-brand/25 hover:bg-brand-hover',
  secondary: 'border border-border bg-surface hover:border-brand hover:bg-surface-hover',
  danger: 'bg-danger text-danger-foreground shadow-lg shadow-danger/25 hover:bg-danger/90',
};

export function buttonClasses(variant: Variant = 'primary') {
  return clsx(
    'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 font-medium transition-colors whitespace-nowrap',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    'disabled:cursor-not-allowed disabled:not-aria-busy:opacity-60',
    VARIANTS[variant],
  );
}

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  variant?: Variant;
  loading?: boolean;
  loadingLabel?: string;
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Loading',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(buttonClasses(variant), 'relative')}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <span className={clsx('inline-flex items-center gap-2', loading && 'invisible')}>
        {children}
      </span>
      {loading ? (
        <Loader
          tone="current"
          size={16}
          label={loadingLabel}
          className="absolute inset-0 items-center justify-center"
        />
      ) : null}
    </button>
  );
}
