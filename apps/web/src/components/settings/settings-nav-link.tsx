import type { ComponentType, SVGProps } from 'react';
import Link from 'next/link';
import clsx from 'clsx';

export function settingsNavItemClasses(isActive = false) {
  return clsx(
    'flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    'disabled:cursor-not-allowed',
    isActive ? 'bg-brand/15 text-brand' : 'text-muted hover:bg-surface-hover hover:text-foreground',
  );
}

type SettingsNavLinkProps = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  isActive: boolean;
};

export function SettingsNavLink({ href, label, icon: Icon, isActive }: SettingsNavLinkProps) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      aria-current={isActive ? 'page' : undefined}
      className={settingsNavItemClasses(isActive)}
    >
      <Icon aria-hidden className="size-4.5" />
      {label}
    </Link>
  );
}
