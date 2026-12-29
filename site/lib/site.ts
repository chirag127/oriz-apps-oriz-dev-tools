import {
  type BreadcrumbItem,
  breadcrumbListJsonLd,
  buildMetadata,
  type FaqItem,
  faqPageJsonLd,
  type HowToStepInput,
  howToJsonLd,
  type JsonLdObject,
  type SiteConfig,
  webApplicationJsonLd,
} from '@chirag127/oriz-seo';
import type { Metadata } from 'next';

export const BASE_PATH = '/dev-tools';
export const SITE_URL = 'https://oriz.in/dev-tools/';

export const SITE: SiteConfig = {
  name: 'Oriz Dev Tools',
  url: SITE_URL,
  tagline: 'Free browser-only developer tools: JSON, JWT, hash, regex, cron, SQL, diff, subnet and Mermaid.',
  description:
    'Free privacy-first developer utilities that run locally in your browser. Format JSON, decode JWTs, test regex, build cron jobs, format SQL, calculate subnets and draw Mermaid diagrams with zero server uploads.',
  locale: 'en_IN',
  icons: {
    icon: [{ url: `${BASE_PATH}/favicon.svg`, type: 'image/svg+xml' }],
  },
  manifest: `${BASE_PATH}/manifest.webmanifest`,
};

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

export interface HowToStep {
  readonly title: string;
  readonly text: string;
}

export function absoluteUrl(pathname: string): string {
  const clean = pathname.replace(/^\/+/, '');
  return new URL(clean, SITE_URL).href;
}

export function buildPageMetadata(input: {
  readonly title: string;
  readonly description: string;
  readonly pathname: string;
  readonly noindex?: boolean;
}): Metadata {
  const relPath = input.pathname === '/' ? '' : input.pathname.replace(/^\/+/, '');
  return buildMetadata({
    site: SITE,
    page: {
      title: input.title,
      description: input.description,
      path: relPath,
      noindex: input.noindex,
      trailingSlash: 'always',
    },
  });
}

export function buildToolJsonLd(params: {
  readonly name: string;
  readonly description: string;
  readonly pathname: string;
  readonly howToTitle: string;
  readonly steps: readonly HowToStep[];
  readonly faqs: readonly FaqItem[];
  readonly crumbs: readonly Crumb[];
}): readonly JsonLdObject[] {
  const url = absoluteUrl(params.pathname);
  const breadcrumbItems: BreadcrumbItem[] = params.crumbs.map((c) => ({
    name: c.label,
    url: c.href.startsWith('http') ? c.href : absoluteUrl(c.href),
  }));
  const howToSteps: HowToStepInput[] = params.steps.map((s) => ({
    name: s.title,
    text: s.text,
  }));

  return [
    webApplicationJsonLd({
      name: `${params.name} — ${SITE.name}`,
      description: params.description,
      url,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (Web Browser)',
      price: '0',
      priceCurrency: 'USD',
    }),
    howToJsonLd({
      name: params.howToTitle,
      description: params.description,
      url,
      tools: [`${params.name} by Oriz`],
      steps: howToSteps,
    }),
    faqPageJsonLd(params.faqs),
    breadcrumbListJsonLd(breadcrumbItems),
  ];
}

export type { FaqItem };
