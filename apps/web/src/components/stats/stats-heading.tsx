import type { ReactNode } from 'react';

export function StatsHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-3 text-xs font-semibold tracking-wider text-muted uppercase">{children}</h3>
  );
}
