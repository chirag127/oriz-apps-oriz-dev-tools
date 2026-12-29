'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Label } from '@chirag127/oriz-ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import { htmlDecode, htmlEncode, urlDecode, urlEncode } from '@/lib/tools/crypto';

const SAMPLE_URL = 'https://oriz.in/dev-tools/url-encode/?q=hello+world&tag=a%26b&lang=en-IN';

export default function UrlEncodeTool() {
  const [urlIn, setUrlIn] = useState(SAMPLE_URL);
  const [urlDir, setUrlDir] = useState<'encode' | 'decode'>('encode');
  const [htmlIn, setHtmlIn] = useState('<script>alert("hi & bye")</script>');
  const [htmlDir, setHtmlDir] = useState<'encode' | 'decode'>('encode');

  const urlOut = useMemo(() => {
    if (urlDir === 'encode') return { ok: true, output: urlEncode(urlIn), error: '' };
    return urlDecode(urlIn);
  }, [urlIn, urlDir]);

  const queryParams = useMemo(() => {
    try {
      const parsed = new URL(
        urlIn.includes('://') ? urlIn : `https://example.com/?${urlIn.replace(/^\?/, '')}`,
      );
      return [...parsed.searchParams.entries()];
    } catch {
      return [];
    }
  }, [urlIn]);

  const htmlOut = useMemo(
    () => (htmlDir === 'encode' ? htmlEncode(htmlIn) : htmlDecode(htmlIn)),
    [htmlIn, htmlDir],
  );

  return (
    <Tabs defaultValue="url">
      <TabsList>
        <TabsTrigger value="url">URL &amp; Query Params</TabsTrigger>
        <TabsTrigger value="html">HTML Entities</TabsTrigger>
      </TabsList>

      <TabsContent value="url" className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={urlDir === 'encode' ? 'default' : 'outline'}
            onClick={() => setUrlDir('encode')}
          >
            Encode
          </Button>
          <Button
            type="button"
            variant={urlDir === 'decode' ? 'default' : 'outline'}
            onClick={() => setUrlDir('decode')}
          >
            Decode
          </Button>
        </div>

        {!urlOut.ok && <Alert variant="destructive">{urlOut.error}</Alert>}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="url-in">Input string or URL</Label>
            <Textarea
              id="url-in"
              value={urlIn}
              onChange={(e) => setUrlIn(e.target.value)}
              rows={6}
              spellCheck={false}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="url-out">Output</Label>
              <CopyButton value={urlOut.output} />
            </div>
            <Textarea id="url-out" value={urlOut.output} readOnly rows={6} spellCheck={false} />
          </div>
        </div>

        {queryParams.length > 0 && (
          <div className="rounded-lg border">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-3 py-2 font-medium">Query key</th>
                  <th className="px-3 py-2 font-medium">Decoded value</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {queryParams.map(([k, v], i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: duplicate query keys allowed
                  <tr key={`${k}-${i}`}>
                    <td className="px-3 py-1.5 font-semibold">{k}</td>
                    <td className="px-3 py-1.5 break-all">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TabsContent>

      <TabsContent value="html" className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={htmlDir === 'encode' ? 'default' : 'outline'}
            onClick={() => setHtmlDir('encode')}
          >
            Escape HTML
          </Button>
          <Button
            type="button"
            variant={htmlDir === 'decode' ? 'default' : 'outline'}
            onClick={() => setHtmlDir('decode')}
          >
            Unescape HTML
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="html-in">Input</Label>
            <Textarea
              id="html-in"
              value={htmlIn}
              onChange={(e) => setHtmlIn(e.target.value)}
              rows={6}
              spellCheck={false}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="html-out">Output</Label>
              <CopyButton value={htmlOut} />
            </div>
            <Textarea id="html-out" value={htmlOut} readOnly rows={6} spellCheck={false} />
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
