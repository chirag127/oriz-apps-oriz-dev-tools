/**
 * Structured-data conversions (JSON/YAML/CSV/XML) plus deterministic cURL converter.
 * Heavy parsers are dynamically imported only when their format is used.
 */

export type DataFormat = 'json' | 'yaml' | 'csv' | 'xml';

export const FORMAT_LABELS: Record<DataFormat, string> = {
  json: 'JSON',
  yaml: 'YAML',
  csv: 'CSV',
  xml: 'XML',
};

export async function parseData(text: string, format: DataFormat): Promise<unknown> {
  if (!text.trim()) throw new Error('Input is empty');
  switch (format) {
    case 'json':
      return JSON.parse(text);
    case 'yaml': {
      const { load } = await import('js-yaml');
      return load(text);
    }
    case 'csv': {
      const Papa = (await import('papaparse')).default;
      const res = Papa.parse(text.trim(), { header: true, dynamicTyping: true, skipEmptyLines: true });
      const firstErr = res.errors[0];
      if (firstErr) throw new Error(firstErr.message);
      return res.data;
    }
    case 'xml': {
      const { XMLParser } = await import('fast-xml-parser');
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        parseAttributeValue: true,
      });
      return parser.parse(text);
    }
  }
}

export async function serializeData(value: unknown, format: DataFormat): Promise<string> {
  switch (format) {
    case 'json':
      return JSON.stringify(value, null, 2);
    case 'yaml': {
      const { dump } = await import('js-yaml');
      return dump(value, { indent: 2, lineWidth: 120 });
    }
    case 'csv': {
      const Papa = (await import('papaparse')).default;
      const rows = Array.isArray(value) ? value : [value];
      return Papa.unparse(rows as object[]);
    }
    case 'xml': {
      const { XMLBuilder } = await import('fast-xml-parser');
      const builder = new XMLBuilder({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        format: true,
        indentBy: '  ',
      });
      return builder.build(value);
    }
  }
}

export async function convertData(text: string, from: DataFormat, to: DataFormat): Promise<string> {
  const parsed = await parseData(text, from);
  return serializeData(parsed, to);
}

// ---------- Deterministic cURL parser -> fetch / Python / Go ----------

export interface ParsedCurl {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body?: string;
}

function tokenizeShell(input: string): string[] {
  const cleaned = input.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i] ?? '';
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (quote === '"' && ch === '\\' && i + 1 < cleaned.length) {
        i += 1;
        cur += cleaned[i] ?? '';
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur.length > 0) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) tokens.push(cur);
  return tokens;
}

export function parseCurl(input: string): ParsedCurl {
  const tokens = tokenizeShell(input);
  if (tokens.length === 0) throw new Error('Empty cURL command');
  let idx = tokens[0]?.toLowerCase() === 'curl' ? 1 : 0;
  let method: string | undefined;
  let url = '';
  const headers: Record<string, string> = {};
  let body: string | undefined;

  while (idx < tokens.length) {
    const tok = tokens[idx] ?? '';
    if (tok === '-X' || tok === '--request') {
      method = (tokens[idx + 1] ?? 'GET').toUpperCase();
      idx += 2;
    } else if (tok === '-H' || tok === '--header') {
      const raw = tokens[idx + 1] ?? '';
      const colon = raw.indexOf(':');
      if (colon > 0) {
        headers[raw.slice(0, colon).trim()] = raw.slice(colon + 1).trim();
      }
      idx += 2;
    } else if (tok === '-d' || tok === '--data' || tok === '--data-raw' || tok === '--data-binary') {
      body = tokens[idx + 1] ?? '';
      idx += 2;
    } else if (tok === '-u' || tok === '--user') {
      const creds = tokens[idx + 1] ?? '';
      headers.Authorization = `Basic ${btoa(creds)}`;
      idx += 2;
    } else if (tok.startsWith('http://') || tok.startsWith('https://')) {
      url = tok;
      idx += 1;
    } else if (!tok.startsWith('-') && !url) {
      url = tok;
      idx += 1;
    } else {
      idx += 1;
    }
  }

  if (!url) throw new Error('No URL found in cURL command');
  const resolvedMethod = method ?? (body !== undefined ? 'POST' : 'GET');
  return { url, method: resolvedMethod, headers, body };
}

export type CurlTarget = 'fetch' | 'python' | 'go';

export function curlToCode(input: string, target: CurlTarget): string {
  const req = parseCurl(input);
  const hasHeaders = Object.keys(req.headers).length > 0;

  if (target === 'fetch') {
    const opts: string[] = [`  method: ${JSON.stringify(req.method)},`];
    if (hasHeaders) {
      opts.push(`  headers: ${JSON.stringify(req.headers, null, 4).replace(/\n/g, '\n  ')},`);
    }
    if (req.body !== undefined) {
      opts.push(`  body: ${JSON.stringify(req.body)},`);
    }
    return `const response = await fetch(${JSON.stringify(req.url)}, {\n${opts.join('\n')}\n});\nconst data = await response.text();\nconsole.log(data);`;
  }

  if (target === 'python') {
    const lines = ['import requests', ''];
    if (hasHeaders) {
      lines.push(`headers = ${JSON.stringify(req.headers, null, 4)}`);
    }
    if (req.body !== undefined) {
      lines.push(`data = ${JSON.stringify(req.body)}`);
    }
    const args = [JSON.stringify(req.url)];
    if (hasHeaders) args.push('headers=headers');
    if (req.body !== undefined) args.push('data=data');
    lines.push(`response = requests.${req.method.toLowerCase()}(${args.join(', ')})`);
    lines.push('print(response.text)');
    return lines.join('\n');
  }

  const lines = [
    'package main',
    '',
    'import (',
    '  "fmt"',
    '  "io"',
    '  "net/http"',
    ...(req.body !== undefined ? ['  "strings"'] : []),
    ')',
    '',
    'func main() {',
    req.body !== undefined
      ? `  body := strings.NewReader(${JSON.stringify(req.body)})`
      : '  var body io.Reader = nil',
    `  req, _ := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, body)`,
  ];
  for (const [k, v] of Object.entries(req.headers)) {
    lines.push(`  req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
  }
  lines.push('  resp, _ := http.DefaultClient.Do(req)');
  lines.push('  defer resp.Body.Close()');
  lines.push('  out, _ := io.ReadAll(resp.Body)');
  lines.push('  fmt.Println(string(out))');
  lines.push('}');
  return lines.join('\n');
}
