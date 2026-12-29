'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import { parseTimestamp } from '@/lib/tools/net-time';

export default function TimestampTool() {
  const [input, setInput] = useState('1765411200');
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const result = useMemo(() => parseTimestamp(input, now ?? Date.now()), [input, now]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1 space-y-1">
          <Label htmlFor="ts-input">Unix seconds, milliseconds or a date string</Label>
          <Input
            id="ts-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="font-mono"
            spellCheck={false}
          />
        </div>
        <Button type="button" onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}>
          Now
        </Button>
      </div>

      {now !== null && (
        <p className="text-xs text-muted-foreground">
          Current Unix time: <span className="font-mono">{Math.floor(now / 1000)}</span>
        </p>
      )}

      {!result.ok && <Alert variant="destructive">{result.error}</Alert>}
      {result.view && (
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ['Epoch seconds', String(result.view.epochSec)],
              ['Epoch milliseconds', String(result.view.epochMs)],
              ['ISO 8601', result.view.iso],
              ['UTC', result.view.utc],
              ['India (IST)', result.view.ist],
              ['Relative', result.view.relative],
            ] as const
          ).map(([label, val]) => (
            <div key={label} className="flex items-center justify-between gap-2 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate font-mono text-sm font-medium">{val}</p>
              </div>
              <CopyButton value={val} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
