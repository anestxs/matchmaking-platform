import type { ReactNode } from 'react';
import clsx from 'clsx';

type InfoTileProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

export function InfoTile({ label, children, className }: InfoTileProps) {
  return (
    <div className={clsx('holo rounded-xl border border-border p-4', className)}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 font-semibold break-all">{children}</dd>
    </div>
  );
}
