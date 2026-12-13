import { jsonrepair } from 'jsonrepair';

export interface ParseResult {
  readonly ok: boolean;
  readonly value?: unknown;
  readonly error?: string;
  readonly line?: number;
  readonly col?: number;
}

export function lineColFromPos(text: string, pos: number): { line: number; col: number } {
  let line = 1;
  let col = 1;
  for (let i = 0; i < pos && i < text.length; i += 1) {
    if (text[i] === '\n') {
      line += 1;
      col = 1;
    } else {
      col += 1;
    }
  }
  return { line, col };
}

function posFromMessage(msg: string): number | null {
  const m = msg.match(/position (\d+)/i);
  return m?.[1] ? Number(m[1]) : null;
}

function findErrorPos(text: string): number {
  const m = text.match(/[,:]\s*(?=[,}\]])|,(?=\s*[}\]])/);
  if (m && m.index !== undefined) return m.index + m[0].length;
  return Math.max(0, text.replace(/\s+$/, '').length - 1);
}

/** Parse JSON with friendly line and column details on syntax error. */
export function parseJson(text: string): ParseResult {
  if (!text.trim()) return { ok: false, error: 'Empty input' };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const lc = msg.match(/line (\d+) column (\d+)/i);
    if (lc?.[1] && lc[2]) {
      return { ok: false, error: msg, line: Number(lc[1]), col: Number(lc[2]) };
    }
    const pos = posFromMessage(msg) ?? findErrorPos(text);
    const { line, col } = lineColFromPos(text, pos);
    return { ok: false, error: msg, line, col };
  }
}

export function formatJson(value: unknown, indent: number | '\t' = 2): string {
  return JSON.stringify(value, null, indent);
}

export function minifyJson(value: unknown): string {
  return JSON.stringify(value);
}

/** Deterministic repair of malformed JSON (trailing commas, single quotes, unquoted keys, comments). */
export function repairJson(input: string, indent = 2): { ok: boolean; output: string; error: string } {
  if (!input.trim()) return { ok: false, output: '', error: 'Empty input' };
  try {
    const repaired = jsonrepair(input);
    const parsed: unknown = JSON.parse(repaired);
    return { ok: true, output: JSON.stringify(parsed, null, indent), error: '' };
  } catch (e) {
    return { ok: false, output: '', error: e instanceof Error ? e.message : String(e) };
  }
}

/** Recursively sort object keys while keeping array order intact. */
export function sortKeys(value: unknown, desc = false): unknown {
  if (Array.isArray(value)) return value.map((item) => sortKeys(item, desc));
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      desc ? b.localeCompare(a) : a.localeCompare(b),
    );
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      out[k] = sortKeys(v, desc);
    }
    return out;
  }
  return value;
}

export interface JsonStats {
  readonly bytes: number;
  readonly keys: number;
  readonly arrays: number;
  readonly objects: number;
  readonly maxDepth: number;
  readonly nodes: number;
}

export function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

export function jsonStats(value: unknown, byteLen?: number): JsonStats {
  let keys = 0;
  let arrays = 0;
  let objects = 0;
  let maxDepth = 0;
  let nodes = 0;
  const walk = (v: unknown, depth: number): void => {
    nodes += 1;
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(v)) {
      arrays += 1;
      for (const item of v) walk(item, depth + 1);
    } else if (v && typeof v === 'object') {
      objects += 1;
      for (const val of Object.values(v as Record<string, unknown>)) {
        keys += 1;
        walk(val, depth + 1);
      }
    }
  };
  walk(value, 0);
  const bytes = byteLen ?? byteLength(JSON.stringify(value));
  return { bytes, keys, arrays, objects, maxDepth, nodes };
}

export interface FlatRow {
  readonly path: string;
  readonly value: unknown;
}

export function flattenJson(value: unknown, prefix = ''): FlatRow[] {
  const rows: FlatRow[] = [];
  const walk = (v: unknown, path: string): void => {
    if (Array.isArray(v)) {
      if (v.length === 0) rows.push({ path, value: [] });
      v.forEach((item, i) => {
        walk(item, path ? `${path}.${i}` : String(i));
      });
    } else if (v && typeof v === 'object') {
      const entries = Object.entries(v as Record<string, unknown>);
      if (entries.length === 0) rows.push({ path, value: {} });
      for (const [k, val] of entries) {
        walk(val, path ? `${path}.${k}` : k);
      }
    } else {
      rows.push({ path, value: v });
    }
  };
  walk(value, prefix);
  return rows;
}

const NEEDS_QUOTE = /[",\n\r]/;

function csvCell(v: unknown): string {
  const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return NEEDS_QUOTE.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function jsonToCsv(value: unknown, delimiter = ','): string {
  if (!Array.isArray(value)) throw new Error('CSV export needs a top-level JSON array');
  if (value.length === 0) return '';
  const allObjects = value.every((r) => r && typeof r === 'object' && !Array.isArray(r));
  if (!allObjects) {
    return ['value', ...value.map((r) => csvCell(r))].join('\n');
  }
  const cols: string[] = [];
  for (const row of value as Record<string, unknown>[]) {
    for (const k of Object.keys(row)) {
      if (!cols.includes(k)) cols.push(k);
    }
  }
  const head = cols.map(csvCell).join(delimiter);
  const lines = (value as Record<string, unknown>[]).map((row) =>
    cols.map((c) => csvCell(row[c])).join(delimiter),
  );
  return [head, ...lines].join('\n');
}

export function splitCsvLine(line: string, delimiter = ','): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] ?? '';
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function coerceCsv(s: string): unknown {
  if (s === '') return '';
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null') return null;
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s);
  return s;
}

export function csvToJson(text: string, delimiter = ','): unknown[] {
  const nonEmpty = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((r) => r.trim() !== '');
  if (nonEmpty.length === 0) return [];
  const headerLine = nonEmpty[0];
  if (!headerLine) return [];
  const header = splitCsvLine(headerLine, delimiter);
  return nonEmpty.slice(1).map((line) => {
    const cells = splitCsvLine(line, delimiter);
    const obj: Record<string, unknown> = {};
    header.forEach((h, i) => {
      obj[h] = coerceCsv(cells[i] ?? '');
    });
    return obj;
  });
}

/** Deterministic JSON Schema (draft 2020-12) inference from any parsed JSON value. */
export function inferJsonSchema(value: unknown): Record<string, unknown> {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...inferNode(value),
  };
}

function inferNode(value: unknown): Record<string, unknown> {
  if (value === null) return { type: 'null' };
  if (typeof value === 'boolean') return { type: 'boolean' };
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number' };
  }
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      return { type: 'string', format: 'date-time' };
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return { type: 'string', format: 'date' };
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return { type: 'string', format: 'email' };
    }
    if (/^https?:\/\/\S+$/.test(value)) {
      return { type: 'string', format: 'uri' };
    }
    return { type: 'string' };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array', items: {} };
    const itemSchemas = value.map(inferNode);
    return { type: 'array', items: mergeSchemas(itemSchemas) };
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      properties[k] = inferNode(v);
      required.push(k);
    }
    return { type: 'object', properties, required };
  }
  return {};
}

function mergeSchemas(schemas: readonly Record<string, unknown>[]): Record<string, unknown> {
  const first = schemas[0];
  if (!first) return {};
  if (schemas.length === 1) return first;

  const allObjects = schemas.every((s) => s.type === 'object');
  if (allObjects) {
    const propBuckets = new Map<string, Record<string, unknown>[]>();
    const counts = new Map<string, number>();
    for (const s of schemas) {
      const props = (s.properties ?? {}) as Record<string, Record<string, unknown>>;
      for (const [k, v] of Object.entries(props)) {
        const list = propBuckets.get(k) ?? [];
        list.push(v);
        propBuckets.set(k, list);
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, list] of propBuckets.entries()) {
      properties[k] = mergeSchemas(list);
      if (counts.get(k) === schemas.length) required.push(k);
    }
    return { type: 'object', properties, required };
  }

  const types = new Set<string>();
  for (const s of schemas) {
    const t = s.type;
    if (typeof t === 'string') types.add(t);
    else if (Array.isArray(t)) {
      for (const item of t) {
        if (typeof item === 'string') types.add(item);
      }
    }
  }
  if (types.size === 1) {
    const [only] = [...types];
    return { type: only };
  }
  if (types.size === 2 && types.has('integer') && types.has('number')) {
    return { type: 'number' };
  }
  return { type: [...types] };
}
