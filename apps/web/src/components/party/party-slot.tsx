import clsx from 'clsx';
import PlusIcon from '@/assets/icons/plus.svg';
import { IconButton } from '@/components/ui/icon-button';

type PartySlotProps = {
  open: boolean;
  onInvite?: () => void;
};

export function PartySlot({ open, onInvite }: PartySlotProps) {
  return (
    <li
      aria-hidden={!open}
      inert={!open}
      className={clsx(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex items-center gap-3 px-2 py-1.5 text-sm text-muted">
          <span
            aria-hidden
            className="size-9 shrink-0 rounded-full border border-dashed border-border"
          />
          <span className="flex-1">Open slot</span>
          {onInvite ? (
            <IconButton label="Invite a friend" tone="brand" onClick={onInvite}>
              <PlusIcon aria-hidden className="size-4" />
            </IconButton>
          ) : null}
        </div>
      </div>
    </li>
  );
}
