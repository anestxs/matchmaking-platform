'use client';

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import SendIcon from '@/assets/icons/send.svg';
import { useChatThread } from '@/components/chat/chat-thread-context';
import { ComposerDraftBanner } from '@/components/chat/composer-draft-banner';
import { useChatMutations, useSendMessage } from '@/components/chat/use-chat';
import { Button } from '@/components/ui/button';
import { MESSAGE_MAX_LENGTH } from '@/lib/chat';
import type { FriendUser } from '@/lib/friends';

type ChatComposerProps = {
  me: FriendUser;
  conversationId: string;
};

export function ChatComposer({ me, conversationId }: ChatComposerProps) {
  const { draft, clearDraft } = useChatThread();
  const { send } = useSendMessage(me.id, me);
  const { editMessage } = useChatMutations(me.id);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const editingId = draft?.mode === 'edit' ? draft.message.id : null;
  const [body, setBody] = useState('');
  const [syncedEditingId, setSyncedEditingId] = useState(editingId);

  if (editingId !== syncedEditingId) {
    setSyncedEditingId(editingId);
    setBody(draft?.mode === 'edit' ? draft.message.body : '');
  }

  const draftId = draft?.message.id;

  useEffect(() => {
    if (draftId) inputRef.current?.focus();
  }, [draftId]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = body.trim();

    if (!text) return;

    if (draft?.mode === 'edit') {
      if (text !== draft.message.body) {
        editMessage.mutate({ conversationId, messageId: draft.message.id, body: text });
      }
      clearDraft();
      return;
    }

    send(conversationId, text, draft?.mode === 'reply' ? draft.message : null);
    setBody('');
    clearDraft();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape' && draft) {
      event.preventDefault();
      event.stopPropagation();
      clearDraft();
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form onSubmit={submit}>
      <ComposerDraftBanner />
      <div className="flex items-end gap-2">
        <label className="sr-only" htmlFor={`composer-${conversationId}`}>
          Message
        </label>
        <textarea
          ref={inputRef}
          id={`composer-${conversationId}`}
          value={body}
          rows={1}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="Write a message"
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/30 focus:outline-none"
        />
        <Button type="submit" disabled={!body.trim()}>
          <SendIcon aria-hidden className="size-4.5" />
          <span className="sr-only">
            {draft?.mode === 'edit' ? 'Save message' : 'Send message'}
          </span>
        </Button>
      </div>
    </form>
  );
}
