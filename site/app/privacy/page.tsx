import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy policy',
  description:
    'How Oriz Dev Tools handles your data: every core tool runs locally in your browser with zero uploads.',
  pathname: '/privacy/',
});

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
        <p className="text-muted-foreground">
          Oriz Dev Tools is built to run locally in your browser. Core formatting, hashing, decoding, diffing,
          subnet math and Mermaid rendering never upload your inputs or files to any server.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Local-only processing</h2>
        <p className="text-sm text-muted-foreground">
          Files you drop into the Hash or Base64 tools, tokens pasted into the JWT decoder, and payloads
          pasted into JSON Studio are processed strictly inside your browser tab memory using standard Web
          APIs (such as WebCrypto).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Optional client-side AI assist</h2>
        <p className="text-sm text-muted-foreground">
          Four tools (Regex, Cron, SQL and Mermaid) include an optional AI assist button powered by{' '}
          <code>@chirag127/oriz-ai</code>. Nothing is sent until you click the button and accept the
          once-per-device AI consent notice. You can reorder providers, switch to on-device models, or
          configure your own API keys in{' '}
          <a className="underline hover:text-foreground" href="https://oriz.in/settings/">
            AI &amp; account settings
          </a>
          . Never enter secrets, production credentials or private keys into an AI prompt.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Analytics and browser storage</h2>
        <p className="text-sm text-muted-foreground">
          Your theme preference, AI consent choice and AI settings are saved in your browser localStorage.
          Analytics and advertising are inactive in this version. No analytics or advertising consent banner
          is shown.
        </p>
      </section>

      <p className="text-sm">
        <Link href="/" className="font-medium underline hover:text-muted-foreground">
          Back to all developer tools
        </Link>
      </p>
    </article>
  );
}
