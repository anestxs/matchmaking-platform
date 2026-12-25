import Image from 'next/image';
import clsx from 'clsx';

const SIZES = {
  sm: 'size-9 text-sm',
  md: 'size-11 text-base',
  lg: 'size-20 text-3xl shadow-2xl shadow-brand/25',
};

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
};

export function Avatar({ name, src, size = 'sm' }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={clsx(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-brand to-accent font-semibold text-brand-foreground uppercase',
        SIZES[size],
      )}
    >
      {src ? <Image src={src} alt="" fill unoptimized className="object-cover" /> : name[0]}
    </span>
  );
}
