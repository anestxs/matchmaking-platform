'use client';

import CheckIcon from '@/assets/icons/check.svg';
import PlusIcon from '@/assets/icons/plus.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { IconButton } from '@/components/ui/icon-button';
import { type Friend, playerId } from '@/lib/friends';

type FriendPickerProps = {
  friends: Friend[];
  selected: string[];
  onToggle: (userId: string) => void;
  emptyText: string;
};

export function FriendPicker({ friends, selected, onToggle, emptyText }: FriendPickerProps) {
  if (friends.length === 0) {
    return <p className="text-sm text-muted">{emptyText}</p>;
  }

  return (
    <ul className="-mx-2 flex flex-col">
      {friends.map((entry) => {
        const picked = selected.includes(entry.user.id);

        return (
          <FriendRow key={entry.id} user={entry.user} online={entry.online}>
            <IconButton
              label={`${picked ? 'Remove' : 'Add'} ${playerId(entry.user)}`}
              tone="brand"
              aria-pressed={picked}
              onClick={() => onToggle(entry.user.id)}
            >
              {picked ? (
                <CheckIcon aria-hidden className="size-4 text-brand" />
              ) : (
                <PlusIcon aria-hidden className="size-4" />
              )}
            </IconButton>
          </FriendRow>
        );
      })}
    </ul>
  );
}
