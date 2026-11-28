import { useId } from 'react';
import clsx from 'clsx';

type LoaderProps = {
  size?: number;
  tone?: 'brand' | 'current';
  label?: string;
  className?: string;
};

const SEGMENT = 'animate-loader-wave motion-reduce:animate-none';

export function Loader({ size = 32, tone = 'brand', label = 'Loading', className }: LoaderProps) {
  const gradientId = `loader-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const fill = tone === 'brand' ? `url(#${gradientId})` : 'currentColor';

  return (
    <span role="status" className={clsx('inline-flex', className)}>
      <svg viewBox="15 26 70 48" height={size} width={(size * 70) / 48} aria-hidden>
        {tone === 'brand' ? (
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--brand)" />
              <stop offset="1" stopColor="var(--accent)" />
            </linearGradient>
          </defs>
        ) : null}

        <g fill={fill}>
          <polygon className={SEGMENT} points="15,74 15,26 25,26 25,74" />
          <polygon
            className={clsx(SEGMENT, '[animation-delay:120ms]')}
            points="15,26 25,26 38,47 38,66"
          />
          <polygon
            className={clsx(SEGMENT, '[animation-delay:240ms]')}
            points="38,47 51,26 61,26 38,66"
          />
          <polygon
            className={clsx(SEGMENT, '[animation-delay:360ms]')}
            points="51,26 61,26 61,74 51,74"
          />
          <path
            className={clsx(SEGMENT, '[animation-delay:480ms]')}
            fillRule="evenodd"
            d="M61 26h7a16.5 16.5 0 0 1 0 33h-7v-10h7a6.5 6.5 0 0 0 0-13h-7z"
          />
        </g>
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
