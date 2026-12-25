'use client';

import { type ReactNode, useId } from 'react';
import clsx from 'clsx';
import { DialogBody } from '@/components/ui/dialog-body';
import { DialogHeader } from '@/components/ui/dialog-header';
import { useModalDialog } from '@/components/ui/use-modal-dialog';

type ModalProps = {
  open: boolean;
  title: string;
  description?: string;
  closable?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({
  open,
  title,
  description,
  closable = false,
  onClose,
  children,
}: ModalProps) {
  const { ref, onCancel, onClick } = useModalDialog(open, onClose);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={onCancel}
      onClick={onClick}
      className={clsx(
        'm-auto max-h-[calc(100%-2rem)] w-[min(28rem,calc(100%-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl shadow-brand/10 outline-none open:flex',
        'translate-y-4 opacity-0 transition-[translate,opacity,display,overlay] transition-discrete duration-300 ease-out',
        'open:translate-none open:opacity-100 starting:open:translate-y-4 starting:open:opacity-0',
        'backdrop:bg-background/70 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
        'motion-reduce:transition-none motion-reduce:backdrop:transition-none',
      )}
    >
      <DialogHeader
        titleId={titleId}
        title={title}
        description={description}
        descriptionId={descriptionId}
        onClose={closable ? onClose : undefined}
      />
      <DialogBody>{children}</DialogBody>
    </dialog>
  );
}
