import clsx from 'clsx';
import PencilIcon from '@/assets/icons/pencil.svg';
import RotateIcon from '@/assets/icons/rotate.svg';
import { chatTime } from '@/components/chat/chat-time';
import { MessageActions } from '@/components/chat/message-actions';
import { MessageReplyQuote } from '@/components/chat/message-reply-quote';
import { MessageStatus } from '@/components/chat/message-status';
import type { ChatMessage } from '@/lib/chat';

type ChatMessageBubbleProps = {
  userId: string;
  message: ChatMessage;
  own: boolean;
  seen: boolean;
  showSender: boolean;
  onRetry: (message: ChatMessage) => void;
};

export function ChatMessageBubble({
  userId,
  message,
  own,
  seen,
  showSender,
  onRetry,
}: ChatMessageBubbleProps) {
  const deleted = message.deletedAt !== null;
  const failed = message.delivery === 'failed';
  const confirmed = message.delivery === undefined;

  return (
    <li
      className={clsx(
        'group flex animate-message-in flex-col motion-reduce:animate-none',
        own ? 'items-end' : 'items-start',
      )}
    >
      {showSender ? (
        <span className="mb-1 px-1 text-xs font-medium text-muted">
          {message.sender ? message.sender.nickname : 'Deleted player'}
        </span>
      ) : null}

      <div className={clsx('flex max-w-[85%] items-center gap-2', own && 'flex-row-reverse')}>
        <div
          tabIndex={confirmed && !deleted ? 0 : undefined}
          className={clsx(
            'relative min-w-0 rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
            own ? 'rounded-br-md' : 'rounded-bl-md',
            deleted
              ? 'border border-dashed border-border text-muted italic'
              : failed
                ? 'bg-danger text-danger-foreground'
                : own
                  ? 'bg-brand text-brand-foreground'
                  : 'border border-border bg-background',
            message.delivery === 'sending' && 'opacity-70',
          )}
        >
          {message.editedAt && !deleted ? (
            <span
              className={clsx(
                'absolute -top-2 flex size-5 items-center justify-center rounded-full not-italic ring-2 ring-surface',
                own
                  ? '-left-2 bg-brand text-brand-foreground'
                  : '-right-2 border border-border bg-background text-foreground',
              )}
            >
              <PencilIcon aria-hidden className="size-2.5" />
              <span className="sr-only">Edited</span>
            </span>
          ) : null}
          {message.replyTo && !deleted ? (
            <MessageReplyQuote reply={message.replyTo} own={own && !failed} />
          ) : null}
          {deleted ? 'Message deleted' : message.body}
          <span
            className={clsx(
              'ml-2 inline-flex translate-y-0.5 items-center gap-1 text-[10px] tabular-nums not-italic',
              own && !deleted ? 'opacity-75' : 'text-muted',
            )}
          >
            {chatTime(message.createdAt)}
            {own && !deleted ? <MessageStatus message={message} seen={seen} /> : null}
          </span>
        </div>

        {confirmed && !deleted ? (
          <MessageActions userId={userId} message={message} own={own} />
        ) : null}
      </div>

      {failed ? (
        <button
          type="button"
          onClick={() => onRetry(message)}
          className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md px-1 text-xs font-medium text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <RotateIcon aria-hidden className="size-3.5" />
          Not sent. Try again
        </button>
      ) : null}
    </li>
  );
}
