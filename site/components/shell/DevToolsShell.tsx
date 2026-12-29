'use client';

import type { SiteFooterProps, SiteNav } from '@chirag127/oriz-layout';
import { OrizPageFrame } from '@chirag127/oriz-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { BASE_PATH } from '@/lib/site';

interface DevToolsShellProps {
  readonly nav: SiteNav;
  readonly footer: Omit<SiteFooterProps, 'linkComponent'>;
  readonly brandIcon: ReactNode;
  readonly children: ReactNode;
}

/** Maintained frame with Next links and basePath-aware indexed search. */
export function DevToolsShell({ nav, footer, brandIcon, children }: DevToolsShellProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  return (
    <div className="oriz-shell">
      <OrizPageFrame
        sidebar={{
          label: nav.label,
          items: [...(nav.items ?? []), ...(nav.bottomItems ?? [])].map((i) => ({
            label: i.title,
            href: i.href,
          })),
          groups: nav.groups?.map((g) => ({
            label: g.title,
            collapsible: true,
            open: g.defaultOpen,
            items: g.items.map((i) => ({ label: i.title, href: i.href })),
          })),
        }}
        currentPath={pathname}
        linkComponent={Link}
        footer={{
          name: footer.brandName ?? 'Oriz Dev Tools',
          blurb: footer.tagline ?? '',
          columns: footer.columns?.map((c) => ({
            title: c.title,
            items: c.items.map((i) => ({ label: i.title, href: i.href })),
          })),
          bottom: footer.bottom,
        }}
        header={{
          name: 'Oriz Dev Tools',
          homeHref: '/',
          brandIcon,
          search: {
            bundlePath: `${BASE_PATH}/pagefind/`,
            placeholder: 'Search dev tools…',
            onNavigate: (url) => {
              if (url.startsWith('http://') || url.startsWith('https://')) {
                window.location.assign(url);
              } else {
                const stripped = url.startsWith(BASE_PATH) ? url.slice(BASE_PATH.length) || '/' : url;
                router.push(stripped);
              }
            },
          },
        }}
      >
        {children}
      </OrizPageFrame>
    </div>
  );
}
