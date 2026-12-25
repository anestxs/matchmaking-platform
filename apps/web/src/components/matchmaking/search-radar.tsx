import { Logo } from '@/components/ui/logo';

export function SearchRadar() {
  return (
    <div aria-hidden className="relative flex size-28 shrink-0 items-center justify-center">
      <span className="absolute inset-0 animate-pulse rounded-full border border-brand/40 motion-reduce:animate-none" />
      <span className="absolute inset-3 animate-pulse rounded-full border border-accent/40 [animation-delay:1s] motion-reduce:animate-none" />
      <span className="absolute inset-6 rounded-full border border-border bg-background/60" />
      <span className="absolute inset-0 animate-spin rounded-full bg-conic from-brand/0 via-brand/0 to-brand/35 [animation-duration:3s] motion-reduce:hidden" />
      <div className="relative size-11 overflow-hidden rounded-[22%] shadow-2xl shadow-brand/25">
        <Logo size={44} />
      </div>
    </div>
  );
}
