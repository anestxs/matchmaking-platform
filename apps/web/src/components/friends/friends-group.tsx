import type { ReactNode } from 'react';

type FriendsGroupProps = {
  title: string;
  count: number;
  children: ReactNode;
};

export function FriendsGroup({ title, count, children }: FriendsGroupProps) {
  const headingId = `friends-${title.toLowerCase()}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <h3
        id={headingId}
        className="flex items-center justify-between px-2 text-xs font-semibold tracking-wide text-muted uppercase"
      >
        {title}
        <span className="tabular-nums">{count}</span>
      </h3>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}
