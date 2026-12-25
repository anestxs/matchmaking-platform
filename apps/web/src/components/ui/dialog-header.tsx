import XIcon from '@/assets/icons/x.svg';
import { IconButton } from '@/components/ui/icon-button';

type DialogHeaderProps = {
  titleId: string;
  title: string;
  description?: string;
  descriptionId?: string;
  onClose?: () => void;
};

export function DialogHeader({
  titleId,
  title,
  description,
  descriptionId,
  onClose,
}: DialogHeaderProps) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6 pb-4">
      <div className="min-w-0">
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-1 text-sm text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {onClose ? (
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose}>
          <XIcon aria-hidden className="size-4" />
        </IconButton>
      ) : null}
    </div>
  );
}
