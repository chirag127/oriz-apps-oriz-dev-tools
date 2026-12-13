import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found | Oriz Dev Tools',
  description: 'This developer tool page does not exist. Pick one of the free browser tools instead.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="space-y-4 py-8">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-muted-foreground">
        This page does not exist. Try one of these developer tools instead:
      </p>
      <ul className="grid max-w-md gap-2">
        <li>
          <Link className="font-medium hover:underline" href="/">
            All developer tools
          </Link>
        </li>
        <li>
          <Link className="font-medium hover:underline" href="/json/">
            JSON Studio
          </Link>
        </li>
        <li>
          <Link className="font-medium hover:underline" href="/jwt/">
            JWT Decoder
          </Link>
        </li>
        <li>
          <Link className="font-medium hover:underline" href="/regex/">
            Regex Tester
          </Link>
        </li>
      </ul>
    </div>
  );
}
