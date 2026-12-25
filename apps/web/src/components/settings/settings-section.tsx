import { type ReactNode, useId } from 'react';
import { Card } from '@/components/ui/card';

type SettingsSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const headingId = useId();

  return (
    <Card as="section" aria-labelledby={headingId} className="p-5 sm:p-7">
      <h2 id={headingId} className="text-2xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      <div className="mt-6">{children}</div>
    </Card>
  );
}
