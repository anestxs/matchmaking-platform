'use client';

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

export function AutoHeight({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const content = contentRef.current;

    if (!content) return;

    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize[0].blockSize);
    });
    observer.observe(content);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      style={{ height }}
      className="-m-3 overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none"
    >
      <div ref={contentRef} className="p-3">
        {children}
      </div>
    </div>
  );
}
