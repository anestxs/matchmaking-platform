export function Glow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-48 left-1/2 size-144 -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
      <div className="absolute top-1/3 -right-40 size-96 rounded-full bg-accent/15 blur-3xl" />
    </div>
  );
}
