'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { useMemo, useState } from 'react';
import { AiPanel } from '@/components/tools/AiPanel';
import { CopyButton } from '@/components/tools/ToolActions';
import { CRON_PRESETS, explainCron } from '@/lib/tools/cron';

const FIELD_LABELS = [
  'Minute (0-59)',
  'Hour (0-23)',
  'Day of month (1-31)',
  'Month (1-12)',
  'Day of week (0-6)',
];

function splitFields(expr: string): string[] {
  const parts = expr.trim().split(/\s+/);
  return Array.from({ length: 5 }, (_, i) => parts[i] ?? '*');
}

export default function CronTool() {
  const [expr, setExpr] = useState('0 9 * * 1-5');
  const fields = splitFields(expr);
  const result = useMemo(() => explainCron(expr), [expr]);

  const setField = (index: number, value: string) => {
    const next = [...fields];
    next[index] = value.trim() || '*';
    setExpr(next.join(' '));
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="cron-expr">Cron expression (5 fields)</Label>
        <div className="flex gap-2">
          <Input
            id="cron-expr"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            className="font-mono text-base"
            spellCheck={false}
          />
          <CopyButton value={expr} size="default" />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-5">
        {FIELD_LABELS.map((label, i) => (
          <div key={label} className="space-y-1">
            <Label htmlFor={`cron-field-${i}`} className="text-xs text-muted-foreground">
              {label}
            </Label>
            <Input
              id={`cron-field-${i}`}
              value={fields[i]}
              onChange={(e) => setField(i, e.target.value)}
              className="font-mono"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CRON_PRESETS.map((p) => (
          <Button type="button" key={p.expr} variant="outline" size="sm" onClick={() => setExpr(p.expr)}>
            {p.label}
          </Button>
        ))}
      </div>

      {result.ok ? (
        <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
          <p className="text-lg font-semibold" data-testid="cron-explain">
            {result.text}
          </p>
          {result.nextRuns.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Next 5 runs (UTC)</p>
              <ul className="mt-1 space-y-0.5 font-mono text-xs">
                {result.nextRuns.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <Alert variant="destructive">{result.error}</Alert>
      )}

      <AiPanel
        feature="dev-tools.cron-draft"
        title="Plain words to cron (optional AI)"
        instruction="Convert the schedule description into a standard 5-field Unix cron expression. Reply with only the 5 fields separated by spaces."
        placeholder="For example: every weekday at 6:30 pm"
        label="Draft cron"
        onResult={(answer) => {
          const line = answer.replace(/`/g, '').trim().split('\n')[0] ?? '';
          if (line.split(/\s+/).length === 5) setExpr(line);
        }}
      />
    </div>
  );
}
