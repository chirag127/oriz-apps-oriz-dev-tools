import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';
import { DEV_TOOLS, toolHref } from '@/lib/tools/registry';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const paths = ['/', ...DEV_TOOLS.map((t) => toolHref(t.slug)), '/privacy/'];
  return paths.map((path) => ({ url: absoluteUrl(path), lastModified }));
}
