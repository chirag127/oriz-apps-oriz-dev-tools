'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { Fragment, useMemo, useState } from 'react';
import { AiPanel } from '@/components/tools/AiPanel';
import { explainRegex, runRegex } from '@/lib/tools/regex';

const FLAGS = ['g', 'i', 'm', 's', 'u'] as const;

const SAMPLE_TEXT = `Contact: dev@oriz.in, support@example.com
Invalid: user@, @nope.com
Order IDs: ORD-2026-0042, ORD-2025-1180`;

/** Pulls a /pattern/flags or a bare pattern out of an AI answer. */
function extractPattern(text: string): { pattern: string; flags: string } {
  const trimmed = text
    .trim()
    .replace(/^`+|`+$/g, '')
    .trim();
  const slash = trimmed.match(/^\/(.+)\/([gimsuyd]*)$/s);
  if (slash?.[1]) return { pattern: slash[1], flags: slash[2] ?? '' };
  const firstLine = trimmed.split('\n')[0] ?? '';
  return { pattern: firstLine, flags: '' };
}

export default function RegexTool() {
  const [pattern, setPattern] = useState('[\\w.+-]+@[\\w-]+\\.[\\w.]+');
  const [flags, setFlags] = useState('gi');
  const [text, setText] = useState(SAMPLE_TEXT);

  const result = useMemo(() => runRegex(pattern, flags, text), [pattern, flags, text]);
  const explained = useMemo(() => explainRegex(pattern, flags), [pattern, flags]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  const highlighted = useMemo(() => {
    if (!result.ok || result.matches.length === 0) return [text];
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    for (const m of result.matches) {
      if (m.end <= cursor || m.match === '') continue;
      parts.push(<Fragment key={`t-${m.index}`}>{text.slice(cursor, m.index)}</Fragment>);
      parts.push(
        <mark
          key={`m-${m.index}`}
          className="rounded-sm bg-amber-300/60 px-0.5 text-foreground dark:bg-amber-500/40"
        >
          {text.slice(m.index, m.end)}
        </mark>,
      );
      cursor = m.end;
    }
    parts.push(<Fragment key="tail">{text.slice(cursor)}</Fragment>);
    return parts;
  }, [result, text]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1 space-y-1">
          <Label htmlFor="regex-pattern">Pattern</Label>
          <div className="flex items-center gap-1 font-mono">
            <span className="text-muted-foreground">/</span>
            <Input
              id="regex-pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              spellCheck={false}
              className="font-mono"
            />
            <span className="text-muted-foreground">/{flags}</span>
          </div>
        </div>
        <fieldset className="flex items-center gap-2 pb-2">
          <legend className="sr-only">Flags</legend>
          {FLAGS.map((f) => (
            <label key={f} className="inline-flex items-center gap-1 font-mono text-sm">
              <input
                type="checkbox"
                checked={flags.includes(f)}
                onChange={() => toggleFlag(f)}
                className="size-4 accent-primary"
              />
              {f}
            </label>
          ))}
        </fieldset>
      </div>

      {!result.ok && <Alert variant="destructive">{result.error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="regex-text">Test text</Label>
          <Textarea id="regex-text" value={text} onChange={(e) => setText(e.target.value)} rows={8} />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">
            Highlighted matches <Badge variant="outline">{result.matches.length}</Badge>
          </p>
          <div
            className="min-h-28 rounded-md border bg-muted/30 px-3 py-2 font-mono text-sm whitespace-pre-wrap break-words"
            data-testid="regex-highlight"
          >
            {highlighted}
          </div>
        </div>
      </div>

      {result.matches.length > 0 && (
        <div className="max-h-64 overflow-auto rounded-lg border">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Match</th>
                <th className="px-3 py-2">Index</th>
                <th className="px-3 py-2">Groups</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {result.matches.slice(0, 200).map((m, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: match order is stable
                <tr key={i}>
                  <td className="px-3 py-1.5 text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-1.5 break-all">{m.match}</td>
                  <td className="px-3 py-1.5">
                    {m.index}-{m.end}
                  </td>
                  <td className="px-3 py-1.5 break-all">
                    {[...m.groups, ...Object.entries(m.named).map(([k, v]) => `${k}=${v}`)].join(', ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section aria-labelledby="regex-explain" className="space-y-2">
        <h2 id="regex-explain" className="text-base font-semibold">
          What this pattern means (no AI)
        </h2>
        <ul className="divide-y rounded-lg border text-sm">
          {explained.tokens.map((t, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: token order is stable
            <li key={i} className="flex gap-3 px-3 py-1.5">
              <code className="w-36 shrink-0 break-all font-mono text-xs font-semibold">{t.token}</code>
              <span className="text-muted-foreground">{t.meaning}</span>
            </li>
          ))}
          {explained.flagNotes.map((f) => (
            <li key={`flag-${f.token}`} className="flex gap-3 px-3 py-1.5">
              <code className="w-36 shrink-0 font-mono text-xs font-semibold">flag {f.token}</code>
              <span className="text-muted-foreground">{f.meaning}</span>
            </li>
          ))}
        </ul>
      </section>

      <AiPanel
        feature="dev-tools.regex-draft"
        title="Draft a regex from plain words (optional AI)"
        instruction="You write JavaScript regular expressions. Reply with only the regex literal in the form /pattern/flags. No explanation."
        placeholder="For example: Indian PAN numbers like ABCDE1234F"
        label="Draft regex"
        onResult={(answer) => {
          const next = extractPattern(answer);
          if (next.pattern) {
            setPattern(next.pattern);
            if (next.flags) setFlags(next.flags);
          }
        }}
      />
      <p className="text-xs text-muted-foreground">
        AI drafts fill the pattern box above, so the matches and the token breakdown test them right away on
        your sample text.
      </p>
    </div>
  );
}
