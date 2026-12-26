'use client';

import { toast } from 'sonner';
import CopyIcon from '@/assets/icons/copy.svg';

export function EntryCodeButton({ code }: { code: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Code copied.');
    } catch {
      toast.error('Could not copy the code. Select it and copy it by hand.');
    }
  }

  return (
    <button
      type="button"
      title="Copy the tournament code"
      onClick={() => void copy()}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-brand hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <span className="font-semibold tracking-widest text-foreground tabular-nums select-all">
        {code}
      </span>
      <CopyIcon aria-hidden className="size-3.5" />
    </button>
  );
}
