import clsx from 'clsx';
import type { ChatReply } from '@/lib/chat';

type MessageReplyQuoteProps = {
  reply: ChatReply;
  own: boolean;
};

export function MessageReplyQuote({ reply, own }: MessageReplyQuoteProps) {
  return (
    <span
      className={clsx(
        'mb-1.5 flex flex-col border-l-2 pl-2 text-xs',
        own ? 'border-brand-foreground/60 text-brand-foreground/80' : 'border-brand text-muted',
      )}
    >
      <span className="font-semibold">{reply.sender?.nickname ?? 'Deleted player'}</span>
      <span className={clsx('line-clamp-2', reply.deleted && 'italic')}>
        {reply.deleted ? 'Message deleted' : reply.body}
      </span>
    </span>
  );
}
