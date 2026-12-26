'use client';

import PencilIcon from '@/assets/icons/pencil.svg';
import ReplyIcon from '@/assets/icons/reply.svg';
import XIcon from '@/assets/icons/x.svg';
import { useChatThread } from '@/components/chat/chat-thread-context';
import { IconButton } from '@/components/ui/icon-button';

export function ComposerDraftBanner() {
  const { draft, clearDraft } = useChatThread();

  if (!draft) return null;

  const editing = draft.mode === 'edit';
  const Icon = editing ? PencilIcon : ReplyIcon;

  return (
    <div className="mb-2 flex animate-fade-in items-center gap-3 rounded-xl border border-border bg-background px-3 py-2 motion-reduce:animate-none">
      <Icon aria-hidden className="size-4 shrink-0 text-brand" />
      <div className="min-w-0 flex-1 text-xs">
        <p className="font-semibold text-brand">
          {editing
            ? 'Editing message'
            : `Replying to ${draft.message.sender?.nickname ?? 'a deleted player'}`}
        </p>
        <p className="truncate text-muted">{draft.message.body}</p>
      </div>
      <IconButton label={editing ? 'Cancel editing' : 'Cancel reply'} onClick={clearDraft}>
        <XIcon aria-hidden className="size-4" />
      </IconButton>
    </div>
  );
}
