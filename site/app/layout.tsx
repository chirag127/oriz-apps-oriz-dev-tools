import { AdsProvider, adsInitScript } from '@chirag127/oriz-ads';
import { themeInitScript } from '@chirag127/oriz-browser';
import { buildMetadata } from '@chirag127/oriz-seo';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteShell } from '@/components/shell/SiteShell';
import { SITE } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = buildMetadata({ site: SITE });

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f5f0' },
    { media: '(prefers-color-scheme: dark)', color: '#111820' },
  ],
  colorScheme: 'light dark',
};

const INIT_SCRIPT = `${themeInitScript};${adsInitScript}`;

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: small init script prevents theme and ad flash */}
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body className="min-h-svh antialiased">
        <AdsProvider enabled={false} client={undefined} consentRevision={1} routeClass="sensitive">
          <SiteShell>{children}</SiteShell>
        </AdsProvider>
      </body>
    </html>
  );
}
