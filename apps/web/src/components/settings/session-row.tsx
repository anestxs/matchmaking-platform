'use client';

import MonitorIcon from '@/assets/icons/monitor.svg';
import SmartphoneIcon from '@/assets/icons/smartphone.svg';
import XIcon from '@/assets/icons/x.svg';
import { IconButton } from '@/components/ui/icon-button';
import { describeDevice, lastActive, type Session } from '@/lib/sessions';

type SessionRowProps = {
  session: Session;
  pending: boolean;
  onRevoke: (session: Session) => void;
};

export function SessionRow({ session, pending, onRevoke }: SessionRowProps) {
  const { name, mobile } = describeDevice(session.device);
  const Icon = mobile ? SmartphoneIcon : MonitorIcon;

  return (
    <li className="flex items-center gap-4 rounded-xl border border-border bg-background p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
        <Icon aria-hidden className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{name}</p>
        <p className="text-sm text-muted">
          {session.current ? 'This device' : lastActive(session.lastUsedAt)}
        </p>
      </div>

      {session.current ? null : (
        <IconButton
          label={`Sign out ${name}`}
          tone="danger"
          disabled={pending}
          onClick={() => onRevoke(session)}
        >
          <XIcon aria-hidden className="size-4" />
        </IconButton>
      )}
    </li>
  );
}
