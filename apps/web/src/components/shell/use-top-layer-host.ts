'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

export function useTopLayerHost() {
  const isClient = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const [host] = useState(() =>
    typeof document === 'undefined' ? null : document.createElement('div'),
  );

  useEffect(() => {
    if (!host) return;

    const modals: HTMLDialogElement[] = [];

    function place() {
      const live = modals.filter((dialog) => dialog.isConnected && dialog.open);
      modals.splice(0, modals.length, ...live);

      const parent = modals.at(-1) ?? document.body;
      if (host && host.parentElement !== parent) parent.append(host);
    }

    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        if (!(target instanceof HTMLDialogElement)) continue;

        const index = modals.indexOf(target);
        if (index !== -1) modals.splice(index, 1);
        if (target.open && target.matches(':modal')) modals.push(target);
      }
      place();
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    place();

    return () => {
      observer.disconnect();
      host.remove();
    };
  }, [host]);

  return isClient ? host : null;
}
