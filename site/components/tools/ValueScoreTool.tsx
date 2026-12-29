'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Button } from '@chirag127/oriz-ui/button';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { DownloadIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CopyButton, downloadText } from '@/components/tools/ToolActions';
import { parseRatiosCsv, SAMPLE_RATIOS_CSV, scoredToCsv, scoreStocks } from '@/lib/tools/value-score';

type Mode = 'primary' | 'alt';

const fmt = (v: number | null | undefined, digits = 2): string =>
  typeof v === 'number' ? v.toLocaleString('en-IN', { maximumFractionDigits: digits }) : '-';

export default function ValueScoreTool() {
  const [input, setInput] = useState(SAMPLE_RATIOS_CSV);
  const [mode, setMode] = useState<Mode>('primary');

  const parsed = useMemo(() => parseRatiosCsv(input), [input]);
  const scored = useMemo(() => (parsed.ok ? scoreStocks(parsed.rows) : []), [parsed]);
  const rows = useMemo(() => {
    if (mode === 'primary') return scored;
    return scored
      .filter((r) => r.altRank !== null)
      .sort((a, b) => (a.altRank as number) - (b.altRank as number));
  }, [scored, mode]);
  const csv = useMemo(() => scoredToCsv(scored), [scored]);
  const dropped = parsed.ok ? parsed.rows.length - scored.length : 0;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="value-input">Ratios (CSV or TSV with a header row)</Label>
        <Textarea
          id="value-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={8}
          spellCheck={false}
        />
        <p className="text-xs text-muted-foreground">
          Columns: ticker plus any of pe, pb, sales, market_cap, dividend_yield. Leave a cell empty when a
          ratio is not known.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setInput(SAMPLE_RATIOS_CSV)}>
          Load sample
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setInput('ticker,pe,pb,sales,market_cap,dividend_yield\n')}
        >
          Clear
        </Button>
        <fieldset className="flex gap-1 rounded-lg border-0 bg-muted p-1">
          <legend className="sr-only">Ranking method</legend>
          {(
            [
              ['primary', '4-factor (Value 50)'],
              ['alt', '3-factor (no dividend)'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                mode === value ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </fieldset>
        <div className="ml-auto flex gap-2">
          <CopyButton value={scored.length > 0 ? csv : ''} label="Copy CSV" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={scored.length === 0}
            onClick={() => downloadText(csv, 'value-scores.csv', 'text/csv;charset=utf-8')}
          >
            <DownloadIcon className="size-3.5" aria-hidden="true" />
            Download
          </Button>
        </div>
      </div>

      {!parsed.ok && <Alert variant="destructive">{parsed.error}</Alert>}
      {parsed.ok && parsed.warnings.length > 0 && <Alert>{parsed.warnings.join(' ')}</Alert>}

      {parsed.ok && (
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{scored.length} ranked</Badge>
          {dropped > 0 && <Badge variant="outline">{dropped} dropped (no valid factor)</Badge>}
          {rows[0] && <Badge variant="secondary">Cheapest: {rows[0].ticker}</Badge>}
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <table
            className="w-full text-xs sm:text-sm [&_td]:px-2 [&_th]:px-2 sm:[&_td]:px-3 sm:[&_th]:px-3"
            data-testid="value-table"
          >
            <caption className="sr-only">Stocks ranked by value score, cheapest first</caption>
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Rank
                </th>
                <th scope="col" className="px-3 py-2">
                  Ticker
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Score
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  P/E
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  P/B
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Div yield %
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const rank = mode === 'primary' ? r.rank : r.altRank;
                const score = mode === 'primary' ? r.valueScore : r.altValueScore;
                return (
                  <tr key={r.ticker} className="border-t">
                    <td className="px-3 py-2 font-mono">{rank}</td>
                    <td className="px-3 py-2 font-mono font-medium">{r.ticker}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">{fmt(score, 3)}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(r.pe)}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(r.pb)}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(r.dividendYield)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        A quantitative screen for general information only, not investment advice. A low valuation can be a
        value trap.
      </p>
    </div>
  );
}
