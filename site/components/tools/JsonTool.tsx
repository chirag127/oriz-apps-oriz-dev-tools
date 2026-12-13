'use client';

import { useMemo, useState } from 'react';
import { CopyButton, downloadText } from '@/components/tools/ToolActions';
import { Button } from '@/components/ui/button';
import { Label, Textarea } from '@/components/ui/fields';
import { Alert, Badge, NativeSelect } from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  repairJson,
  sortKeys,
} from '@/lib/tools/json';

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

  const parsed = useMemo(() => parseJson(input), [input]);
  const stats = useMemo(
    () => (parsed.ok ? jsonStats(parsed.value, byteLength(input)) : null),
    [parsed, input],
  );
  const flatRows = useMemo(() => (parsed.ok ? flattenJson(parsed.value).slice(0, 200) : []), [parsed]);

  const indentVal = indent === '\t' ? '\t' : Number(indent);

  const runFormat = () => {
    setActionError('');
    setNotice('');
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
    setActionError('');
    setNotice('');
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const min = minifyJson(parsed.value);
    setOutput(min);
    setNotice('Minified JSON.');
  };

  const runRepair = () => {
    setActionError('');
    setNotice('');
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
    setActionError('');
    setNotice('');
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
    setActionError('');
    setNotice('');
    if (!parsed.ok) {
      setActionError(parsed.error ?? 'Invalid JSON');
      return;
    }
    const schema = formatJson(inferJsonSchema(parsed.value), 2);
    setOutput(schema);
    setNotice('Inferred JSON Schema (draft 2020-12).');
  };

  const runJsonToCsv = () => {
    setActionError('');
    setNotice('');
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
    setActionError('');
    setNotice('');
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
        <Button onClick={runFormat}>Format</Button>
        <Button variant="outline" onClick={runMinify}>
          Minify
        </Button>
        <Button variant="outline" onClick={runRepair}>
          Repair JSON
        </Button>
        <Button variant="outline" onClick={() => runSort(false)}>
          Sort keys A-Z
        </Button>
        <Button variant="outline" onClick={runSchema}>
          Infer Schema
        </Button>
        <Button variant="outline" onClick={runJsonToCsv}>
          JSON → CSV
        </Button>
        <Button variant="outline" onClick={runCsvToJson}>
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
            onChange={(e) => setIndent(e.target.value as '2' | '4' | '\t')}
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
                  <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLE_JSON)}>
                    Sample
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setInput('')}>
                    Clear
                  </Button>
                </div>
              </div>
              <Textarea
                id="json-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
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
