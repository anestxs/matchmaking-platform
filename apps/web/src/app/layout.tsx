import './globals.css';

import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import clsx from 'clsx';
import { ChatCenter } from '@/components/chat/chat-center';
import { ChatDrawerProvider } from '@/components/chat/chat-drawer-context';
import { FriendsDrawerProvider } from '@/components/friends/friends-drawer-context';
import { DashboardViewProvider } from '@/components/home/dashboard-view-context';
import { MatchmakingRealtime } from '@/components/matchmaking/matchmaking-realtime';
import { PartyRealtime } from '@/components/party/party-realtime';
import { MobileMenu } from '@/components/shell/mobile-menu';
import { SettingsLink } from '@/components/shell/settings-link';
import { SiteLogo } from '@/components/shell/site-logo';
import { ThemeScript } from '@/components/shell/theme-script';
import { ThemeToggle } from '@/components/shell/theme-toggle';
import { Toaster } from '@/components/shell/toaster';
import { StatsDrawerProvider } from '@/components/stats/stats-drawer-context';
import { TournamentRealtime } from '@/components/tournaments/tournament-realtime';
import { AuthProvider } from '@/lib/auth-context';
import { QueryProvider } from '@/lib/query-provider';
import { RealtimeProvider } from '@/lib/realtime-provider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'Matchmaking Platform',
    template: '%s | Matchmaking Platform',
  },
  description: 'Build a party, queue by skill rating, and play ranked matches and tournaments.',
  applicationName: 'Matchmaking Platform',
  openGraph: {
    type: 'website',
    siteName: 'Matchmaking Platform',
    title: 'Matchmaking Platform',
    description: 'Build a party, queue by skill rating, and play ranked matches and tournaments.',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={clsx(geistSans.variable, 'h-full antialiased')}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <AuthProvider>
            <RealtimeProvider>
              <FriendsDrawerProvider>
                <StatsDrawerProvider>
                  <DashboardViewProvider>
                    <ChatDrawerProvider>
                      <SiteLogo />
                      <div className="fixed top-4 right-4 z-50 hidden items-center gap-2 sm:flex">
                        <SettingsLink />
                        <ThemeToggle />
                      </div>
                      <MobileMenu />
                      {children}
                      <Toaster />
                      <PartyRealtime />
                      <MatchmakingRealtime />
                      <TournamentRealtime />
                      <ChatCenter />
                    </ChatDrawerProvider>
                  </DashboardViewProvider>
                </StatsDrawerProvider>
              </FriendsDrawerProvider>
            </RealtimeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
