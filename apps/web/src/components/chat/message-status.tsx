import CheckDoubleIcon from '@/assets/icons/check-double.svg';
import CheckIcon from '@/assets/icons/check.svg';
import ClockIcon from '@/assets/icons/clock.svg';
import type { ChatMessage } from '@/lib/chat';

type MessageStatusProps = {
  message: ChatMessage;
  seen: boolean;
};

export function MessageStatus({ message, seen }: MessageStatusProps) {
  if (message.delivery === 'failed') return null;

  const [Icon, label] =
    message.delivery === 'sending'
      ? [ClockIcon, 'Sending']
      : seen
        ? [CheckDoubleIcon, 'Seen']
        : [CheckIcon, 'Sent'];

  return (
    <>
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">{label}</span>
    </>
  );
}
