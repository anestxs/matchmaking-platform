import type { ReactNode } from 'react';

export function DialogBody({ children }: { children: ReactNode }) {
  return (
    <div
      data-dialog-body
      className="mr-1.5 mb-1.5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto pt-1 pr-4.5 pb-6 pl-6"
    >
      {children}
    </div>
  );
}
