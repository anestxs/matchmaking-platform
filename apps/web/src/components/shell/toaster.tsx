'use client';

import { createPortal } from 'react-dom';
import { Toaster as SonnerToaster } from 'sonner';
import { useTopLayerHost } from '@/components/shell/use-top-layer-host';
import { useTheme } from '@/lib/use-theme';

export function Toaster() {
  const theme = useTheme();
  const host = useTopLayerHost();

  if (!host) return null;

  return createPortal(
    <SonnerToaster
      theme={theme}
      position="bottom-center"
      richColors
      closeButton
      duration={5000}
      toastOptions={{
        classNames: {
          default:
            'data-[styled=true]:!border-border data-[styled=true]:!bg-surface data-[styled=true]:!text-foreground data-[styled=true]:!shadow-2xl data-[styled=true]:!shadow-brand/10',
          closeButton:
            '!border-border !bg-surface !text-muted !transition-colors hover:!bg-surface-hover hover:!text-foreground',
        },
      }}
    />,
    host,
  );
}
