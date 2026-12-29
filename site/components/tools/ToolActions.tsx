'use client';

import { Button } from '@chirag127/oriz-ui/button';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';

export function CopyButton({
  value,
  label = 'Copy',
  size = 'sm',
}: {
  readonly value: string;
  readonly label?: string;
  readonly size?: 'sm' | 'default';
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts; ignore silently.
    }
  };

  return (
    <Button type="button" variant="outline" size={size} onClick={() => void handleCopy()} disabled={!value}>
      {copied ? (
        <CheckIcon className="size-3.5" aria-hidden="true" />
      ) : (
        <CopyIcon className="size-3.5" aria-hidden="true" />
      )}
      {copied ? 'Copied' : label}
    </Button>
  );
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  downloadBlob(blob, filename);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
