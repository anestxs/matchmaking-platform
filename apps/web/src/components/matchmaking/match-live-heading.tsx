import type { ReactNode } from 'react';

type MatchLiveHeadingProps = {
  title: string;
  description: string;
  aside?: ReactNode;
};

export function MatchLiveHeading({ title, description, aside }: MatchLiveHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span aria-hidden className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          {title}
        </h2>
        <p className="text-sm text-muted">{description}</p>
      </div>

      {aside}
    </div>
  );
}
