/** Line-level LCS text diff and deep structural JSON diff. Pure, no deps. */

export interface LineDiffOp {
  readonly type: 'eq' | 'add' | 'del';
  readonly line: string;
  readonly leftLine?: number;
  readonly rightLine?: number;
}

export function lineDiff(a: string, b: string): LineDiffOp[] {
  const A = a.split('\n');
  const B = b.split('\n');
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    if (!row || !nextRow) continue;
    for (let j = m - 1; j >= 0; j -= 1) {
      row[j] = A[i] === B[j] ? (nextRow[j + 1] ?? 0) + 1 : Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const ops: LineDiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const leftVal = A[i] ?? '';
    const rightVal = B[j] ?? '';
    if (leftVal === rightVal) {
      ops.push({ type: 'eq', line: leftVal, leftLine: i + 1, rightLine: j + 1 });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      ops.push({ type: 'del', line: leftVal, leftLine: i + 1 });
      i += 1;
    } else {
      ops.push({ type: 'add', line: rightVal, rightLine: j + 1 });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ type: 'del', line: A[i] ?? '', leftLine: i + 1 });
    i += 1;
  }
  while (j < m) {
    ops.push({ type: 'add', line: B[j] ?? '', rightLine: j + 1 });
    j += 1;
  }
  return ops;
}

export type JsonDiffKind = 'add' | 'remove' | 'change';

export interface JsonDiffEntry {
  readonly path: string;
  readonly kind: JsonDiffKind;
  readonly left?: unknown;
  readonly right?: unknown;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((x, i) => deepEqual(x, b[i]));
  }
  if (isRecord(a) && isRecord(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => k in b && deepEqual(a[k], b[k]));
  }
  return false;
}

export function diffJson(left: unknown, right: unknown, path = ''): JsonDiffEntry[] {
  const out: JsonDiffEntry[] = [];
  const walk = (l: unknown, r: unknown, p: string): void => {
    if (isRecord(l) && isRecord(r)) {
      const keys = [...new Set([...Object.keys(l), ...Object.keys(r)])].sort();
      for (const k of keys) {
        const cp = p ? `${p}.${k}` : k;
        if (!(k in l)) out.push({ path: cp, kind: 'add', right: r[k] });
        else if (!(k in r)) out.push({ path: cp, kind: 'remove', left: l[k] });
        else walk(l[k], r[k], cp);
      }
      return;
    }
    if (Array.isArray(l) && Array.isArray(r)) {
      const len = Math.max(l.length, r.length);
      for (let i = 0; i < len; i += 1) {
        const cp = p ? `${p}.${i}` : String(i);
        if (i >= l.length) out.push({ path: cp, kind: 'add', right: r[i] });
        else if (i >= r.length) out.push({ path: cp, kind: 'remove', left: l[i] });
        else walk(l[i], r[i], cp);
      }
      return;
    }
    if (!deepEqual(l, r)) {
      out.push({ path: p || '(root)', kind: 'change', left: l, right: r });
    }
  };
  walk(left, right, path);
  return out;
}

export interface DiffSummary {
  readonly added: number;
  readonly removed: number;
  readonly changed: number;
  readonly total: number;
}

export function summarizeJsonDiff(entries: readonly JsonDiffEntry[]): DiffSummary {
  let added = 0;
  let removed = 0;
  let changed = 0;
  for (const e of entries) {
    if (e.kind === 'add') added += 1;
    else if (e.kind === 'remove') removed += 1;
    else changed += 1;
  }
  return { added, removed, changed, total: entries.length };
}
