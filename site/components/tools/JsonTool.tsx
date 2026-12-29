'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Button } from '@chirag127/oriz-ui/button';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CopyButton, downloadText } from '@/components/tools/ToolActions';
import {
  byteLength,
  csvToJson,
  flattenJson,
  formatJson,
  inferJsonSchema,
  jsonStats,
  jsonToCsv,
  minifyJson,
  parseJson,
  sortKeys,
} from '@/lib/tools/json';
import type { repairJson as RepairJson } from '@/lib/tools/json-repair';

const SAMPLE_JSON = `{
  "service": "oriz-dev-tools",
  "version": "1.0.0",
  "localOnly": true,
  "maintainers": [
    { "name": "Chirag", "role": "owner", "email": "dev@oriz.in" },
    { "name": "Alex", "role": "contributor" }
  ],
  "updatedAt": "2026-12-11T00:00:00Z"
}`;

export default function JsonTool() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<'2' | '4' | '\t'>('2');
  const [output, setOutput] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const revision = useRef(0);

  useEffect(
    () => () => {
      revision.current += 1;
    },
    [],
  );

  const updateInput = (value: string) => {
    revision.current += 1;
    setInput(value);
  };

  const beginAction = () => {
    revision.current += 1;
    setActionError('');
    setNotice('');
    return revision.current;
  };

  const parsed = useMemo(() => parseJson(input), [input]);
  const stats = useMemo(
    () => (parsed.ok ? jsonStats(parsed.value, byteLength(input)) : null),
    [parsed, input],
  );
  const flatRows = useMemo(() => (parsed.ok ? flattenJson(parsed.value).slice(0, 200) : []), [parsed]);

  const indentVal = indent === '\t' ? '\t' : Number(indent);

  const runFormat = () => {
    beginAction();
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const formatted = formatJson(parsed.value, indentVal);
    setInput(formatted);
    setOutput(formatted);
    setNotice('Formatted JSON.');
  };

  const runMinify = () => {
    beginAction();
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const min = minifyJson(parsed.value);
    setOutput(min);
    setNotice('Minified JSON.');
  };

  const runRepair = async () => {
    const request = beginAction();
    let repairJson: typeof RepairJson;
    try {
      // Keep jsonrepair out of the initial bundle; it is only needed on this action.
      ({ repairJson } = await import('@/lib/tools/json-repair'));
    } catch {
      if (request === revision.current) {
        setActionError('Could not load JSON repair. Check your connection and try Repair JSON again.');
      }
      return;
    }
    if (request !== revision.current) return;
    const res = repairJson(input, indent === '\t' ? 2 : Number(indent));
    if (!res.ok) {
      setActionError(res.error);
      return;
    }
    setInput(res.output);
    setOutput(res.output);
    setNotice('Repaired malformed JSON with jsonrepair.');
  };

  const runSort = (desc = false) => {
    beginAction();
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const sorted = formatJson(sortKeys(parsed.value, desc), indentVal);
    setInput(sorted);
    setOutput(sorted);
    setNotice(desc ? 'Sorted object keys (Z-A).' : 'Sorted object keys (A-Z).');
  };

  const runSchema = () => {
    beginAction();
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const schema = formatJson(inferJsonSchema(parsed.value), 2);
    setOutput(schema);
    setNotice('Inferred JSON Schema (draft 2020-12).');
  };

  const runJsonToCsv = () => {
    beginAction();
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    try {
      const csv = jsonToCsv(parsed.value);
      setOutput(csv);
      setNotice('Converted JSON array to CSV.');
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const runCsvToJson = () => {
    beginAction();
    try {
      const rows = csvToJson(input);
      const out = formatJson(rows, 2);
      setOutput(out);
      setNotice(`Converted CSV (${rows.length} rows) to JSON.`);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={runFormat}>
          Format
        </Button>
        <Button type="button" variant="outline" onClick={runMinify}>
          Minify
        </Button>
        <Button type="button" variant="outline" onClick={runRepair}>
          Repair JSON
        </Button>
        <Button type="button" variant="outline" onClick={() => runSort(false)}>
          Sort keys A-Z
        </Button>
        <Button type="button" variant="outline" onClick={runSchema}>
          Infer Schema
        </Button>
        <Button type="button" variant="outline" onClick={runJsonToCsv}>
          JSON → CSV
        </Button>
        <Button type="button" variant="outline" onClick={runCsvToJson}>
          CSV → JSON
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Label htmlFor="json-indent" className="text-xs text-muted-foreground">
            Indent
          </Label>
          <NativeSelect
            id="json-indent"
            size="sm"
            value={indent}
            onChange={(e) => {
              revision.current += 1;
              setIndent(e.target.value as '2' | '4' | '\t');
            }}
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value={'\t'}>Tab</option>
          </NativeSelect>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {parsed.ok ? (
          <Badge variant="default">Valid JSON</Badge>
        ) : (
          <Badge variant="destructive">
            Invalid{parsed.line ? ` (line ${parsed.line}, col ${parsed.col})` : ''}
          </Badge>
        )}
        {stats && (
          <>
            <Badge variant="outline">{stats.bytes} bytes</Badge>
            <Badge variant="outline">{stats.keys} keys</Badge>
            <Badge variant="outline">{stats.objects} objects</Badge>
            <Badge variant="outline">{stats.arrays} arrays</Badge>
            <Badge variant="outline">depth {stats.maxDepth}</Badge>
          </>
        )}
      </div>

      {!parsed.ok && parsed.error && (
        <Alert variant="destructive">
          {parsed.error}
          {parsed.line ? ` — line ${parsed.line}, column ${parsed.col}. Try "Repair JSON" to auto-fix.` : ''}
        </Alert>
      )}
      {actionError && <Alert variant="destructive">{actionError}</Alert>}
      {notice && <Alert>{notice}</Alert>}

      <Tabs defaultValue="editor">
        <TabsList>
          <TabsTrigger value="editor">Editor &amp; Output</TabsTrigger>
          <TabsTrigger value="flat">Flattened paths ({flatRows.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="editor">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="json-input">Input JSON (or CSV)</Label>
                <div className="flex gap-1.5">
                  <Button type="button" variant="ghost" size="sm" onClick={() => updateInput(SAMPLE_JSON)}>
                    Sample
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => updateInput('')}>
                    Clear
                  </Button>
                </div>
              </div>
              <Textarea
                id="json-input"
                value={input}
                onChange={(e) => updateInput(e.target.value)}
                rows={14}
                spellCheck={false}
                placeholder='{"key": "value"}'
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="json-output">Output</Label>
                <div className="flex gap-1.5">
                  <CopyButton value={output} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!output}
                    onClick={() => downloadText(output, 'output.json', 'application/json')}
                  >
                    Download
                  </Button>
                </div>
              </div>
              <Textarea
                id="json-output"
                value={output}
                readOnly
                rows={14}
                spellCheck={false}
                placeholder="Click Format, Minify, Repair JSON, Infer Schema or JSON → CSV..."
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="flat">
          {flatRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Enter valid JSON to inspect flattened dot paths.</p>
          ) : (
            <div className="max-h-96 overflow-auto rounded-lg border">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 font-medium">Path</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {flatRows.map((row) => (
                    <tr key={row.path}>
                      <td className="px-3 py-1.5 text-muted-foreground">{row.path}</td>
                      <td className="px-3 py-1.5 break-all">{JSON.stringify(row.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
