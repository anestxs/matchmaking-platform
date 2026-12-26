'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import BarChartIcon from '@/assets/icons/bar-chart.svg';
import MenuIcon from '@/assets/icons/menu.svg';
import MessageIcon from '@/assets/icons/message.svg';
import SettingsIcon from '@/assets/icons/settings.svg';
import UsersIcon from '@/assets/icons/users.svg';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { useFriendsDrawer } from '@/components/friends/friends-drawer-context';
import { ViewToggleMenuRow } from '@/components/home/view-toggle-menu-row';
import { MenuRow } from '@/components/shell/menu-row';
import { ThemeToggle } from '@/components/shell/theme-toggle';
import { useStatsDrawer } from '@/components/stats/stats-drawer-context';
import { Drawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { useAuth } from '@/lib/auth-context';

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { status, user } = useAuth();
  const { openDrawer } = useFriendsDrawer();
  const { openStats } = useStatsDrawer();
  const { show: showChats } = useChatDrawer();

  const signedIn = status === 'authenticated';
  const onDashboard = signedIn && pathname === '/';

  function openFrom(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <div className="fixed top-4 right-4 z-50 sm:hidden">
      <IconButton size="md" label="Open menu" onClick={() => setOpen(true)}>
        <MenuIcon aria-hidden className="size-5" />
      </IconButton>

      <Drawer open={open} title="Menu" onClose={() => setOpen(false)}>
        <nav aria-label="Main menu" className="flex flex-col gap-6">
          {signedIn ? (
            <ul className="flex flex-col gap-1">
              {onDashboard ? (
                <>
                  {user ? <ViewToggleMenuRow userId={user.id} onToggle={openFrom} /> : null}
                  <MenuRow
                    icon={BarChartIcon}
                    label="Ratings and match history"
                    onClick={() => openFrom(openStats)}
                  />
                  <MenuRow
                    icon={UsersIcon}
                    label="Friends"
                    onClick={() => openFrom(() => openDrawer('browse'))}
                  />
                </>
              ) : null}
              <MenuRow
                icon={MessageIcon}
                label="Chats"
                onClick={() => openFrom(() => showChats({ kind: 'list' }))}
              />
              <MenuRow
                icon={SettingsIcon}
                label="Settings"
                href="/settings"
                onClick={() => setOpen(false)}
              />
            </ul>
          ) : null}

          <div className="flex items-center justify-between gap-4 px-3">
            <span className="font-medium">Theme</span>
            <ThemeToggle />
          </div>
        </nav>
      </Drawer>
    </div>
  );
}
