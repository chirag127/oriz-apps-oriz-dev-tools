import { describe, expect, it } from 'vitest';
import {
  convertBases,
  convertColor,
  convertTemp,
  convertUnit,
  parseInBase,
  toBase,
} from '@/lib/tools/convert';
import { explainCron, nextCronRuns } from '@/lib/tools/cron';
import { convertData, curlToCode, parseCurl } from '@/lib/tools/dataformats';
import {
  diagramKind,
  looksLikeMermaid,
  normalizeSvg,
  stripMermaidFences,
  svgDimensions,
} from '@/lib/tools/diagram';
import { deepEqual, diffJson, lineDiff, summarizeJsonDiff } from '@/lib/tools/diff';
import { calculateSubnet, parseTimestamp, splitSubnet } from '@/lib/tools/net-time';
import { explainRegex, runRegex } from '@/lib/tools/regex';
import { DEV_TOOLS, getDevTool, getRelatedTools } from '@/lib/tools/registry';
import { formatSql, minifySql } from '@/lib/tools/sql';

describe('Regex, Cron and SQL', () => {
  it('runs regex and explains tokens deterministically', () => {
    const res = runRegex('(?<year>\\d{4})-(\\d{2})', 'g', 'Dates: 2026-12 and 2025-01');
    expect(res.ok).toBe(true);
    expect(res.matches).toHaveLength(2);
    expect(res.matches[0]?.named).toEqual({ year: '2026' });
    expect(res.matches[0]?.groups).toEqual(['2026', '12']);

    const explained = explainRegex('^[a-z]+\\d{2,4}$', 'gi');
    expect(explained.tokens.some((t) => t.token === '^')).toBe(true);
    expect(explained.tokens.some((t) => t.token === '\\d')).toBe(true);
    expect(explained.tokens.some((t) => t.token === '{2,4}')).toBe(true);
    expect(explained.flagNotes).toHaveLength(2);
  });

  it('explains cron with cronstrue and computes upcoming UTC runs', () => {
    const fixed = new Date('2026-12-11T08:00:00Z');
    const res = explainCron('0 9 * * 1-5', fixed);
    expect(res.ok).toBe(true);
    expect(res.text.toLowerCase()).toContain('09:00');
    expect(res.nextRuns).toHaveLength(5);
    expect(res.nextRuns[0]).toBe('2026-12-11T09:00:00.000Z');
    expect(nextCronRuns('invalid', 3)).toEqual([]);
  });

  it('formats and minifies SQL across dialects', async () => {
    const formatted = await formatSql('select id, name from users where active = true;', 'postgresql');
    expect(formatted.ok).toBe(true);
    expect(formatted.output).toContain('SELECT');
    expect(formatted.output).toContain('FROM');
    expect(minifySql('SELECT id -- comment\nFROM users /* block */')).toBe('SELECT id FROM users');
  });
});

describe('Diff, Converters, Network, Time & Diagrams', () => {
  it('diffs lines and JSON structures', () => {
    const ops = lineDiff('a\nb\nc', 'a\nx\nc\nd');
    expect(ops.some((o) => o.type === 'del' && o.line === 'b')).toBe(true);
    expect(ops.some((o) => o.type === 'add' && o.line === 'x')).toBe(true);
    expect(ops.some((o) => o.type === 'add' && o.line === 'd')).toBe(true);

    const jdiff = diffJson({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 });
    expect(summarizeJsonDiff(jdiff)).toEqual({ added: 1, removed: 0, changed: 1, total: 2 });
    expect(deepEqual({ a: [1, 2] }, { a: [1, 2] })).toBe(true);
  });

  it('converts JSON/YAML/CSV/XML and cURL', async () => {
    const yaml = await convertData('[{"name":"Oriz","ok":true}]', 'json', 'yaml');
    expect(yaml).toContain('name: Oriz');
    const back = await convertData(yaml, 'yaml', 'json');
    expect(JSON.parse(back)).toEqual([{ name: 'Oriz', ok: true }]);

    const csv = await convertData('[{"a":1,"b":"x"}]', 'json', 'csv');
    expect(csv).toContain('a,b');
    const xml = await convertData('{"root":{"item":"ok"}}', 'json', 'xml');
    expect(xml).toContain('<root>');

    const parsed = parseCurl(
      `curl -X POST https://api.example.com/v1 -H "Content-Type: application/json" -d '{"ok":true}'`,
    );
    expect(parsed.method).toBe('POST');
    expect(parsed.headers['Content-Type']).toBe('application/json');
    expect(curlToCode('curl https://oriz.in/', 'fetch')).toContain('fetch("https://oriz.in/"');
    expect(curlToCode('curl https://oriz.in/', 'python')).toContain('requests.get');
    expect(curlToCode('curl https://oriz.in/', 'go')).toContain('http.NewRequest');
  });

  it('converts BigInt bases, units and OKLCH colors', () => {
    expect(parseInBase('0xff', 16)).toBe(255n);
    expect(toBase(255n, 2)).toBe('11111111');
    const b = convertBases('255', 10, 36);
    expect(b.hex).toBe('ff');
    expect(b.custom).toBe('73');

    expect(convertUnit(1, 'KiB', 'B', 'data')).toBe(1024);
    expect(convertTemp(100, 'C', 'F')).toBeCloseTo(212);
    expect(convertTemp(0, 'C', 'K')).toBeCloseTo(273.15);

    const color = convertColor('#2563eb');
    expect(color.hex).toBe('#2563eb');
    expect(color.oklch).toContain('oklch(');
  });

  it('parses timestamps and calculates IPv4 CIDR subnets', () => {
    const ts = parseTimestamp('1765411200', 1_765_411_200_000);
    expect(ts.ok).toBe(true);
    expect(ts.view?.iso).toBe('2025-12-11T00:00:00.000Z');
    expect(ts.view?.epochMs).toBe(1_765_411_200_000);

    const sub = calculateSubnet('192.168.10.25/24');
    expect(sub.ok).toBe(true);
    expect(sub.info?.network).toBe('192.168.10.0');
    expect(sub.info?.broadcast).toBe('192.168.10.255');
    expect(sub.info?.firstHost).toBe('192.168.10.1');
    expect(sub.info?.lastHost).toBe('192.168.10.254');
    expect(sub.info?.usableHosts).toBe(254);
    expect(sub.info?.scope).toContain('RFC 1918');

    expect(calculateSubnet('10.0.0.1/32').info?.usableHosts).toBe(1);
    expect(splitSubnet('192.168.10.0/24', 26)).toEqual([
      '192.168.10.0/26',
      '192.168.10.64/26',
      '192.168.10.128/26',
      '192.168.10.192/26',
    ]);
  });

  it('validates Mermaid helpers and tool registry integrity', () => {
    expect(diagramKind('%% comment\nflowchart TD\nA-->B')).toBe('flowchart');
    expect(looksLikeMermaid('sequenceDiagram\nA->>B: hi')).toBe(true);
    expect(looksLikeMermaid('hello world')).toBe(false);
    expect(stripMermaidFences('```mermaid\nflowchart TD\nA-->B\n```')).toBe('flowchart TD\nA-->B');
    expect(normalizeSvg('<svg style="max-width: 500px" viewBox="0 0 400 200"></svg>')).not.toContain(
      'max-width',
    );
    expect(svgDimensions('<svg viewBox="0 0 400 200"></svg>')).toEqual({ w: 400, h: 200 });

    expect(DEV_TOOLS).toHaveLength(16);
    for (const t of DEV_TOOLS) {
      expect(getDevTool(t.slug).name).toBe(t.name);
      expect(getRelatedTools(t.slug).length).toBeGreaterThan(0);
    }
  });
});
