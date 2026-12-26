import type { ReactNode } from 'react';

export function TeamOpenSlot({ action }: { action?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-2 py-1.5 text-sm text-muted">
      <span
        aria-hidden
        className="size-9 shrink-0 rounded-full border border-dashed border-border"
      />
      <span className="flex-1">Open slot</span>
      {action}
    </li>
  );
}
