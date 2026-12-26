'use client';

import { type ReactNode, useId } from 'react';
import clsx from 'clsx';
import { DialogBody } from '@/components/ui/dialog-body';
import { DialogHeader } from '@/components/ui/dialog-header';
import { useModalDialog } from '@/components/ui/use-modal-dialog';

const SIDES = {
  left: 'left-4 right-auto -translate-x-[calc(100%+2rem)] starting:open:-translate-x-[calc(100%+2rem)]',
  right:
    'right-4 left-auto translate-x-[calc(100%+2rem)] starting:open:translate-x-[calc(100%+2rem)]',
};

const SIZES = {
  md: 'w-[min(22rem,calc(100%-2rem))]',
  lg: 'w-[min(27rem,calc(100%-2rem))]',
};

type DrawerProps = {
  open: boolean;
  side?: keyof typeof SIDES;
  size?: keyof typeof SIZES;
  title: string;
  onClose: () => void;
  onBack?: () => void;
  footer?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
};

export function Drawer({
  open,
  side = 'right',
  size = 'md',
  title,
  onClose,
  onBack,
  footer,
  headerActions,
  children,
}: DrawerProps) {
  const { ref, onCancel, onClick } = useModalDialog(open, onClose);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={onClick}
      className={clsx(
        'fixed top-4 bottom-4 m-0 h-auto max-h-none flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl shadow-brand/10',
        SIDES[side],
        SIZES[size],
        'opacity-0 transition-[translate,opacity,display,overlay] transition-discrete duration-300 ease-out',
        'open:flex open:translate-none open:opacity-100 starting:open:opacity-0',
        'backdrop:bg-background/70 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
        'motion-reduce:transition-none motion-reduce:backdrop:transition-none',
      )}
    >
      <DialogHeader
        titleId={titleId}
        title={title}
        onClose={onClose}
        onBack={onBack}
        actions={headerActions}
      />
      <DialogBody>{children}</DialogBody>
      {footer ? (
        <div className="shrink-0 border-t border-border px-6 pt-3 pb-5">{footer}</div>
      ) : null}
    </dialog>
  );
}
