import type { ReactNode } from 'react';
import ChevronDownIcon from '@/assets/icons/chevron-down.svg';
import XIcon from '@/assets/icons/x.svg';
import { IconButton } from '@/components/ui/icon-button';

type DialogHeaderProps = {
  titleId: string;
  title: string;
  description?: string;
  descriptionId?: string;
  onClose?: () => void;
  onBack?: () => void;
  actions?: ReactNode;
};

export function DialogHeader({
  titleId,
  title,
  description,
  descriptionId,
  onClose,
  onBack,
  actions,
}: DialogHeaderProps) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6 pb-4">
      {onBack ? (
        <IconButton label="Back" onClick={onBack}>
          <ChevronDownIcon aria-hidden className="size-4 rotate-90" />
        </IconButton>
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="truncate text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-1 text-sm text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
      {onClose ? (
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose}>
          <XIcon aria-hidden className="size-4" />
        </IconButton>
      ) : null}
    </div>
  );
}
