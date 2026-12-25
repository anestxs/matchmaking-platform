import type { ReactNode } from 'react';
import clsx from 'clsx';

type CollapseProps = {
  open: boolean;
  children: ReactNode;
};

export function Collapse({ open, children }: CollapseProps) {
  return (
    <div
      inert={!open}
      className={clsx(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <div className="-m-6 min-h-0 overflow-hidden p-6">{children}</div>
    </div>
  );
}
