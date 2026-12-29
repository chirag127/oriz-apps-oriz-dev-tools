'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Label } from '@chirag127/oriz-ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { diffJson, lineDiff, summarizeJsonDiff } from '@/lib/tools/diff';
import { parseJson } from '@/lib/tools/json';

const SAMPLE_LEFT = `{
  "name": "oriz-dev-tools",
  "version": "1.0.0",
  "features": ["json", "jwt", "regex"],
  "legacy": true
}`;

const SAMPLE_RIGHT = `{
  "name": "oriz-dev-tools",
  "version": "1.1.0",
  "features": ["json", "jwt", "regex", "subnet"],
  "localOnly": true
}`;

export default function DiffTool() {
  const [left, setLeft] = useState(SAMPLE_LEFT);
  const [right, setRight] = useState(SAMPLE_RIGHT);

  const textOps = useMemo(() => lineDiff(left, right), [left, right]);
  const textCounts = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const op of textOps) {
      if (op.type === 'add') added += 1;
      else if (op.type === 'del') removed += 1;
    }
    return { added, removed };
  }, [textOps]);

  const jsonDiffState = useMemo(() => {
    const l = parseJson(left);
    const r = parseJson(right);
    if (!l.ok) return { ok: false as const, error: `Left JSON: ${l.error}` };
    if (!r.ok) return { ok: false as const, error: `Right JSON: ${r.error}` };
    const entries = diffJson(l.value, r.value);
    return { ok: true as const, entries, summary: summarizeJsonDiff(entries) };
  }, [left, right]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="diff-left">Original (left)</Label>
          <Textarea
            id="diff-left"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            rows={10}
            spellCheck={false}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="diff-right">Modified (right)</Label>
          <Textarea
            id="diff-right"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            rows={10}
            spellCheck={false}
          />
        </div>
      </div>

      <Tabs defaultValue="text">
        <TabsList>
          <TabsTrigger value="text">
            Line Diff (+{textCounts.added} / -{textCounts.removed})
          </TabsTrigger>
          <TabsTrigger value="json">
            Structural JSON Diff{jsonDiffState.ok ? ` (${jsonDiffState.summary.total})` : ''}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text">
          <div className="max-h-96 overflow-auto rounded-lg border font-mono text-xs">
            {textOps.map((op, idx) => {
              const cls =
                op.type === 'add'
                  ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                  : op.type === 'del'
                    ? 'bg-rose-500/15 text-rose-900 dark:text-rose-200'
                    : '';
              const prefix = op.type === 'add' ? '+' : op.type === 'del' ? '-' : ' ';
              return (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: ordered diff lines
                  key={idx}
                  className={`flex gap-3 px-3 py-0.5 whitespace-pre-wrap ${cls}`}
                >
                  <span className="w-8 shrink-0 text-right text-muted-foreground select-none">
                    {op.leftLine ?? ''}
                  </span>
                  <span className="w-8 shrink-0 text-right text-muted-foreground select-none">
                    {op.rightLine ?? ''}
                  </span>
                  <span className="w-3 shrink-0 select-none">{prefix}</span>
                  <span className="min-w-0 break-all">{op.line}</span>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="json" className="space-y-3">
          {!jsonDiffState.ok ? (
            <Alert variant="destructive">{jsonDiffState.error}</Alert>
          ) : jsonDiffState.entries.length === 0 ? (
            <Alert>Both JSON documents are structurally identical.</Alert>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">Added: {jsonDiffState.summary.added}</Badge>
                <Badge variant="outline">Removed: {jsonDiffState.summary.removed}</Badge>
                <Badge variant="outline">Changed: {jsonDiffState.summary.changed}</Badge>
              </div>
              <div className="overflow-auto rounded-lg border">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b bg-muted/50">
                    <tr>
                      <th className="px-3 py-2">Path</th>
                      <th className="px-3 py-2">Kind</th>
                      <th className="px-3 py-2">Left</th>
                      <th className="px-3 py-2">Right</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {jsonDiffState.entries.map((entry) => (
                      <tr key={`${entry.path}-${entry.kind}`}>
                        <td className="px-3 py-1.5 font-medium">{entry.path}</td>
                        <td className="px-3 py-1.5">
                          <Badge variant={entry.kind === 'remove' ? 'destructive' : 'secondary'}>
                            {entry.kind}
                          </Badge>
                        </td>
                        <td className="px-3 py-1.5 break-all text-muted-foreground">
                          {entry.left !== undefined ? JSON.stringify(entry.left) : '—'}
                        </td>
                        <td className="px-3 py-1.5 break-all">
                          {entry.right !== undefined ? JSON.stringify(entry.right) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
