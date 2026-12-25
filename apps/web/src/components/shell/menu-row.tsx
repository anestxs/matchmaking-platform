import type { FC, SVGProps } from 'react';
import Link from 'next/link';

const ROW_CLASSES =
  'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left font-medium transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

type MenuRowProps = {
  icon: FC<SVGProps<SVGSVGElement>>;
  label: string;
} & ({ href: string; onClick?: () => void } | { href?: undefined; onClick: () => void });

export function MenuRow({ icon: Icon, label, href, onClick }: MenuRowProps) {
  const content = (
    <>
      <Icon aria-hidden className="size-5 text-brand" />
      {label}
    </>
  );

  return (
    <li>
      {href ? (
        <Link href={href} onClick={onClick} className={ROW_CLASSES}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={ROW_CLASSES}>
          {content}
        </button>
      )}
    </li>
  );
}
