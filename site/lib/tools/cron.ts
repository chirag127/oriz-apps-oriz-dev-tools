import cronstrue from 'cronstrue';

export interface CronExplainResult {
  readonly ok: boolean;
  readonly text: string;
  readonly error: string;
  readonly nextRuns: readonly string[];
}

export interface CronPreset {
  readonly label: string;
  readonly expr: string;
}

export const CRON_PRESETS: readonly CronPreset[] = [
  { label: 'Every minute', expr: '* * * * *' },
  { label: 'Every 5 minutes', expr: '*/5 * * * *' },
  { label: 'Every hour', expr: '0 * * * *' },
  { label: 'Daily at 09:00', expr: '0 9 * * *' },
  { label: 'Weekdays at 09:00', expr: '0 9 * * 1-5' },
  { label: 'Monday at 08:30', expr: '30 8 * * 1' },
  { label: '1st of every month', expr: '0 0 1 * *' },
];

function parseFieldSet(spec: string, min: number, max: number): Set<number> | null {
  const out = new Set<number>();
  for (const part of spec.split(',')) {
    const [rangePart, stepStr] = part.split('/');
    if (!rangePart) return null;
    const step = stepStr !== undefined ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) return null;

    if (rangePart === '*') {
      for (let i = min; i <= max; i += step) out.add(i);
    } else if (rangePart.includes('-')) {
      const [aStr, bStr] = rangePart.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) return null;
      for (let i = a; i <= b; i += step) out.add(i);
    } else {
      const n = Number(rangePart);
      if (!Number.isInteger(n) || n < min || n > max) return null;
      if (stepStr !== undefined) {
        for (let i = n; i <= max; i += step) out.add(i);
      } else {
        out.add(n);
      }
    }
  }
  return out.size > 0 ? out : null;
}

/** Compute the next N UTC/local ISO run timestamps for a standard 5-field cron expression. */
export function nextCronRuns(expr: string, count = 5, fromDate = new Date()): string[] {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return [];
  const [minS, hourS, domS, monS, dowS] = parts;
  if (!minS || !hourS || !domS || !monS || !dowS) return [];

  const mins = parseFieldSet(minS, 0, 59);
  const hours = parseFieldSet(hourS, 0, 23);
  const doms = parseFieldSet(domS, 1, 31);
  const mons = parseFieldSet(monS, 1, 12);
  const dowsRaw = parseFieldSet(dowS.replaceAll('7', '0'), 0, 6);
  if (!mins || !hours || !doms || !mons || !dowsRaw) return [];

  const domWild = domS === '*';
  const dowWild = dowS === '*';
  const results: string[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setUTCSeconds(0, 0);
  cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);

  const maxChecks = 525_960; // 1 year of minutes
  for (let checked = 0; checked < maxChecks && results.length < count; checked += 1) {
    const mon = cursor.getUTCMonth() + 1;
    if (!mons.has(mon)) {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    const dom = cursor.getUTCDate();
    const dow = cursor.getUTCDay();
    const dayMatch =
      domWild && dowWild
        ? true
        : domWild
          ? dowsRaw.has(dow)
          : dowWild
            ? doms.has(dom)
            : doms.has(dom) || dowsRaw.has(dow);
    if (!dayMatch) {
      cursor.setUTCDate(dom + 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    const hour = cursor.getUTCHours();
    if (!hours.has(hour)) {
      cursor.setUTCHours(hour + 1, 0, 0, 0);
      continue;
    }
    const min = cursor.getUTCMinutes();
    if (mins.has(min)) {
      results.push(cursor.toISOString());
    }
    cursor.setUTCMinutes(min + 1);
  }
  return results;
}

/** Explain a 5-field (or 6-field) cron expression deterministically using cronstrue. */
export function explainCron(expr: string, fromDate = new Date()): CronExplainResult {
  const trimmed = expr.trim();
  if (!trimmed) return { ok: false, text: '', error: 'Empty cron expression', nextRuns: [] };
  try {
    const text = cronstrue.toString(trimmed, { use24HourTimeFormat: true, throwExceptionOnParseError: true });
    const nextRuns = nextCronRuns(trimmed, 5, fromDate);
    return { ok: true, text, error: '', nextRuns };
  } catch (e) {
    return {
      ok: false,
      text: '',
      error: e instanceof Error ? e.message : String(e),
      nextRuns: [],
    };
  }
}
