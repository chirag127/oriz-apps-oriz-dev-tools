'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton, downloadText } from '@/components/tools/ToolActions';
import { jsonToTypeScript } from '@/lib/tools/json-to-ts';

const SAMPLE = `{
  "id": 42,
  "slug": "oriz-dev-tools",
  "active": true,
  "tags": ["json", "typescript"],
  "users": [
    { "name": "Asha", "admin": true },
    { "name": "Dev", "admin": false, "nickname": "d" }
  ]
}`;

export default function JsonToTsTool() {
  const [input, setInput] = useState(SAMPLE);
  const [rootName, setRootName] = useState('ApiResponse');
  const [useTypeAlias, setUseTypeAlias] = useState(false);
  const [exportKeyword, setExportKeyword] = useState(true);
  const [readonlyProps, setReadonlyProps] = useState(false);

  const result = useMemo(
    () => jsonToTypeScript(input, { rootName, useTypeAlias, exportKeyword, readonlyProps }),
    [input, rootName, useTypeAlias, exportKeyword, readonlyProps],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-48 space-y-1.5">
          <Label htmlFor="ts-root-name">Root type name</Label>
          <Input
            id="ts-root-name"
            value={rootName}
            onChange={(e) => setRootName(e.target.value)}
            placeholder="Root"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={useTypeAlias}
            onChange={(e) => setUseTypeAlias(e.target.checked)}
            className="size-4 accent-primary"
          />
          Use <code>type</code> aliases
        </label>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={exportKeyword}
            onChange={(e) => setExportKeyword(e.target.checked)}
            className="size-4 accent-primary"
          />
          Add <code>export</code>
        </label>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={readonlyProps}
            onChange={(e) => setReadonlyProps(e.target.checked)}
            className="size-4 accent-primary"
          />
          Readonly properties
        </label>
      </div>

      {!result.ok && <Alert variant="destructive">{result.error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="ts-json-in">JSON input</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setInput(SAMPLE)}>
              Sample
            </Button>
          </div>
          <Textarea
            id="ts-json-in"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="ts-code-out">TypeScript output</Label>
            <div className="flex gap-1.5">
              <CopyButton value={result.code} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!result.code}
                onClick={() => downloadText(result.code, `${rootName || 'types'}.ts`)}
              >
                Download .ts
              </Button>
            </div>
          </div>
          <Textarea id="ts-code-out" value={result.code} readOnly rows={14} spellCheck={false} />
        </div>
      </div>
    </div>
  );
}
