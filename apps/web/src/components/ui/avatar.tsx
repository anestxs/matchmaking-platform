import Image from 'next/image';
import clsx from 'clsx';

const SIZES = {
  xs: 'size-8 text-sm',
  sm: 'size-9 text-sm',
  md: 'size-11 text-base',
  lg: 'size-20 text-3xl shadow-2xl shadow-brand/25',
};

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  online?: boolean;
};

export function Avatar({ name, src, size = 'sm', online = false }: AvatarProps) {
  return (
    <span aria-hidden className="relative flex shrink-0">
      <span
        className={clsx(
          'relative flex items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-brand to-accent font-semibold text-brand-foreground uppercase',
          SIZES[size],
        )}
      >
        {src ? <Image src={src} alt="" fill unoptimized className="object-cover" /> : name[0]}
      </span>
      {online ? (
        <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success ring-2 ring-surface" />
      ) : null}
    </span>
  );
}
