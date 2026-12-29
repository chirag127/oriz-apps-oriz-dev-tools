import { describe, expect, it } from 'vitest';
import {
  byteLength,
  csvToJson,
  flattenJson,
  formatJson,
  inferJsonSchema,
  jsonStats,
  jsonToCsv,
  lineColFromPos,
  minifyJson,
  parseJson,
  sortKeys,
  splitCsvLine,
} from '@/lib/tools/json';
import { repairJson } from '@/lib/tools/json-repair';
import { jsonToTypeScript } from '@/lib/tools/json-to-ts';

describe('JSON core', () => {
  it('parses valid JSON and reports line/col on errors', () => {
    const ok = parseJson('{"a":1}');
    expect(ok.ok).toBe(true);
    expect(ok.value).toEqual({ a: 1 });

    expect(parseJson('   ').ok).toBe(false);
    const bad = parseJson('{\n  "a": ,\n}');
    expect(bad.ok).toBe(false);
    expect(bad.line).toBeGreaterThan(0);
    expect(lineColFromPos('ab\ncd', 4)).toEqual({ line: 2, col: 2 });
  });

  it('formats, minifies, repairs and sorts keys', () => {
    expect(formatJson({ a: 1 }, 2)).toBe('{\n  "a": 1\n}');
    expect(minifyJson({ a: 1, b: [1, 2] })).toBe('{"a":1,"b":[1,2]}');
    expect(minifyJson(sortKeys({ b: 1, a: { d: 4, c: 3 } }))).toBe('{"a":{"c":3,"d":4},"b":1}');
    expect(minifyJson(sortKeys({ a: 1, b: 2 }, true))).toBe('{"b":2,"a":1}');

    const repaired = repairJson("{a: 'hello', b: [1, 2,],}");
    expect(repaired.ok).toBe(true);
    expect(JSON.parse(repaired.output)).toEqual({ a: 'hello', b: [1, 2] });
  });

  it('computes stats, bytes and flattened paths', () => {
    const val = { a: [1, 2, { x: 1 }], b: 'y' };
    const stats = jsonStats(val, 10);
    expect(stats.objects).toBe(2);
    expect(stats.arrays).toBe(1);
    expect(stats.keys).toBe(3);
    expect(stats.maxDepth).toBeGreaterThanOrEqual(2);
    expect(byteLength('€')).toBe(3);

    const rows = flattenJson({ a: { b: 1 }, c: [2, 3] });
    expect(rows).toContainEqual({ path: 'a.b', value: 1 });
    expect(rows).toContainEqual({ path: 'c.0', value: 2 });
  });

  it('converts JSON <-> CSV and infers JSON Schema', () => {
    const csv = jsonToCsv([
      { a: 1, b: 2 },
      { a: 3, c: 4 },
    ]);
    expect(csv).toBe('a,b,c\n1,2,\n3,,4');
    expect(splitCsvLine('"a""b",c')).toEqual(['a"b', 'c']);
    expect(csvToJson('a,b\n1,true\n2,false')).toEqual([
      { a: 1, b: true },
      { a: 2, b: false },
    ]);

    const schema = inferJsonSchema({
      email: 'dev@oriz.in',
      url: 'https://oriz.in/',
      createdAt: '2026-12-11T00:00:00Z',
      items: [{ id: 1, note: 'hi' }, { id: 2 }],
    });
    expect(schema.$schema).toContain('2020-12');
    const props = schema.properties as Record<string, Record<string, unknown>>;
    expect(props.email?.format).toBe('email');
    expect(props.url?.format).toBe('uri');
    expect(props.createdAt?.format).toBe('date-time');
    const itemSchema = (props.items?.items ?? {}) as Record<string, unknown>;
    expect(itemSchema.required).toEqual(['id']);
  });
});

describe('JSON to TypeScript', () => {
  it('generates merged interfaces with optional properties', () => {
    const res = jsonToTypeScript(
      JSON.stringify({
        id: 1,
        users: [
          { name: 'Asha', admin: true },
          { name: 'Dev', admin: false, nick: 'd' },
        ],
      }),
      { rootName: 'Payload', readonlyProps: true },
    );
    expect(res.ok).toBe(true);
    expect(res.code).toContain('export interface Payload');
    expect(res.code).toContain('readonly id: number;');
    expect(res.code).toContain('readonly nick?: string;');
  });

  it('supports type aliases and handles invalid JSON', () => {
    const res = jsonToTypeScript('{"x": 1}', { rootName: 'Box', useTypeAlias: true, exportKeyword: false });
    expect(res.ok).toBe(true);
    expect(res.code).toContain('type Box = {');
    expect(jsonToTypeScript('{bad').ok).toBe(false);
  });
});
