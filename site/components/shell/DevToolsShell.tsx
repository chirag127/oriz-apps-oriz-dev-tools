'use client';

import { SiteShell as KitShell, type SiteFooterProps, type SiteNav } from '@chirag127/layout';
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

/** Client wrapper around @chirag127/layout SiteShell using next/link and basePath-aware search navigation. */
export function DevToolsShell({ nav, footer, brandIcon, children }: DevToolsShellProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  return (
    <div className="oriz-shell">
      <KitShell
        brand={{ name: 'Oriz Dev Tools', href: '/', icon: brandIcon }}
        nav={nav}
        currentPath={pathname}
        linkComponent={Link}
        footer={footer}
        search={{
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
        }}
        mainClassName="block min-w-0"
      >
        {children}
      </KitShell>
    </div>
  );
}
