import type { NavGroup, SiteNav } from '@chirag127/layout';
import type { ReactNode } from 'react';
import { DEV_TOOL_GROUPS, DEV_TOOLS, toolHref } from '@/lib/tools/registry';
import { DevToolsShell } from './DevToolsShell';

const groups: NavGroup[] = DEV_TOOL_GROUPS.map((group) => ({
  title: group.title,
  defaultOpen: true,
  items: DEV_TOOLS.filter((tool) => tool.group === group.id).map((tool) => ({
    title: tool.shortName,
    href: toolHref(tool.slug),
  })),
}));

const NAV: SiteNav = {
  label: 'Developer tools',
  items: [{ title: 'All dev tools', href: '/' }],
  groups,
  bottomItems: [{ title: 'Privacy', href: '/privacy/' }],
};

const BRAND_ICON = (
  <span
    className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs font-bold text-primary-foreground"
    aria-hidden="true"
  >
    {'</>'}
  </span>
);

export function SiteShell({ children }: { readonly children: ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <DevToolsShell
      nav={NAV}
      brandIcon={BRAND_ICON}
      footer={{
        brandName: 'Oriz Dev Tools',
        tagline:
          'Free privacy-first developer utilities running locally in your browser. Zero uploads, zero sign-up.',
        columns: [
          {
            title: 'Tool groups',
            items: [
              { title: 'JSON Studio', href: '/json/' },
              { title: 'JWT Decoder', href: '/jwt/' },
              { title: 'Regex Tester', href: '/regex/' },
              { title: 'Mermaid Diagrams', href: '/diagram/' },
            ],
          },
          {
            title: 'More',
            items: [
              { title: 'Privacy policy', href: '/privacy/' },
              { title: 'AI & account settings', href: 'https://oriz.in/settings/' },
              { title: 'Oriz home', href: 'https://oriz.in/' },
              { title: 'Source code (AGPL-3.0-or-later)', href: 'https://github.com/chirag127/oriz-dev-tools' },
            ],
          },
        ],
        bottom: `© ${year} Oriz by Chirag Singhal. Open-source AGPL-3.0-or-later utilities running 100% in your browser.`,
      }}
    >
      {children}
    </DevToolsShell>
  );
}
