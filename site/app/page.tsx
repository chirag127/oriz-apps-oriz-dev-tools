import { JsonLd } from '@chirag127/oriz-seo';
import type { Metadata } from 'next';
import { ToolDirectory } from '@/components/tools/ToolDirectory';
import { absoluteUrl, buildPageMetadata, SITE } from '@/lib/site';
import { DEV_TOOLS, toolHref } from '@/lib/tools/registry';

export const metadata: Metadata = buildPageMetadata({
  title: SITE.name,
  description:
    '16 free browser-only developer tools: JSON Studio, JSON to TypeScript, Format & cURL Converter, Diff, Stock Value Score, JWT Decoder, Hash & HMAC, Base64, URL/HTML, UUID & Passwords, Regex, Cron, SQL Formatter, Timestamps, IPv4 Subnet Calculator and Mermaid Diagrams.',
  pathname: '/',
});

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Oriz Developer Tools',
          itemListElement: DEV_TOOLS.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: absoluteUrl(toolHref(tool.slug)),
          })),
        }}
      />
      <section className="space-y-3 py-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Free developer tools in your browser
        </h1>
        <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg">
          16 fast, privacy-first utilities for JSON, JWTs, hashes, regex, cron, SQL, subnets, format
          conversion and Mermaid diagrams. Everything runs locally on your device.
        </p>
      </section>
      <ToolDirectory />
    </>
  );
}
