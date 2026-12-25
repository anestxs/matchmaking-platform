'use client';

import { type ReactNode, useId } from 'react';
import clsx from 'clsx';
import XIcon from '@/assets/icons/x.svg';
import { IconButton } from '@/components/ui/icon-button';
import { useModalDialog } from '@/components/ui/use-modal-dialog';

type DrawerProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Drawer({ open, title, onClose, children }: DrawerProps) {
  const { ref, onCancel, onClick } = useModalDialog(open, onClose);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={onClick}
      className={clsx(
        'fixed top-4 right-4 bottom-4 left-auto m-0 h-auto max-h-none w-[min(22rem,calc(100%-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl shadow-brand/10',
        'translate-x-[calc(100%+2rem)] opacity-0 transition-[translate,opacity,display,overlay] transition-discrete duration-300 ease-out',
        'open:flex open:translate-none open:opacity-100 starting:open:translate-x-[calc(100%+2rem)] starting:open:opacity-0',
        'backdrop:bg-background/70 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
        'motion-reduce:transition-none motion-reduce:backdrop:transition-none',
      )}
    >
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 id={titleId} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose}>
          <XIcon aria-hidden className="size-4" />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5">{children}</div>
    </dialog>
  );
}
