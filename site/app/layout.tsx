import { AdsProvider, adsInitScript } from '@chirag127/ads';
import { Analytics, ConsentBanner } from '@chirag127/consent';
import { themeInitScript } from '@chirag127/oriz-shell/client';
import { buildMetadata } from '@chirag127/seo';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteShell } from '@/components/shell/SiteShell';
import { BASE_PATH, SITE } from '@/lib/site';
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

const CF_TOKEN = process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN;
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;
const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED;
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: small init script prevents theme and ad flash */}
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
        <Analytics cloudflareToken={CF_TOKEN} ga4Id={GA4_ID} clarityId={CLARITY_ID} />
      </head>
      <body className="min-h-svh antialiased">
        <AdsProvider enabled={ADS_ENABLED} client={ADSENSE_CLIENT}>
          <SiteShell>{children}</SiteShell>
        </AdsProvider>
        <ConsentBanner privacyHref={`${BASE_PATH}/privacy/`} />
      </body>
    </html>
  );
}
