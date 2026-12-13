'use client';

import { useEffect, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import { Input, Label, Textarea } from '@/components/ui/fields';
import { Alert, Badge, NativeSelect } from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  type DigestEncoding,
  HASH_ALGOS,
  type HashAlgo,
  hashBytes,
  hashText,
  hmacSign,
  textToBytes,
} from '@/lib/tools/crypto';

export default function HashTool() {
  const [text, setText] = useState('Hello, Oriz Dev Tools!');
  const [encoding, setEncoding] = useState<DigestEncoding>('hex');
  const [digests, setDigests] = useState<Partial<Record<HashAlgo, string>>>({});
  const [expected, setExpected] = useState('');
  const [fileName, setFileName] = useState('');

  // HMAC state
  const [hmacMsg, setHmacMsg] = useState('payload-to-sign');
  const [hmacKey, setHmacKey] = useState('my-secret-key');
  const [hmacAlgo, setHmacAlgo] = useState<HashAlgo>('SHA-256');
  const [hmacOut, setHmacOut] = useState('');

  useEffect(() => {
    let cancelled = false;
    void Promise.all(HASH_ALGOS.map(async (a) => [a.id, await hashText(text, a.id, encoding)] as const)).then(
      (pairs) => {
        if (cancelled) return;
        const next: Partial<Record<HashAlgo, string>> = {};
        for (const [k, v] of pairs) next[k] = v;
        setDigests(next);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [text, encoding]);

  useEffect(() => {
    let cancelled = false;
    if (!hmacKey) {
      setHmacOut('');
      return;
    }
    void hmacSign(textToBytes(hmacMsg), textToBytes(hmacKey), hmacAlgo, encoding).then((sig) => {
      if (!cancelled) setHmacOut(sig);
    });
    return () => {
      cancelled = true;
    };
  }, [hmacMsg, hmacKey, hmacAlgo, encoding]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(`${file.name} (${file.size.toLocaleString()} bytes)`);
    const buf = new Uint8Array(await file.arrayBuffer());
    const pairs = await Promise.all(
      HASH_ALGOS.map(async (a) => [a.id, await hashBytes(buf, a.id, encoding)] as const),
    );
    const next: Partial<Record<HashAlgo, string>> = {};
    for (const [k, v] of pairs) next[k] = v;
    setDigests(next);
  };

  const trimmedExpected = expected.trim().toLowerCase();
  const matchedAlgo = trimmedExpected
    ? HASH_ALGOS.find((a) => digests[a.id]?.toLowerCase() === trimmedExpected)?.id
    : undefined;

  return (
    <Tabs defaultValue="hash">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="hash">Hash (Text &amp; File)</TabsTrigger>
          <TabsTrigger value="hmac">HMAC Signature</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <Label htmlFor="hash-enc" className="text-xs text-muted-foreground">
            Output
          </Label>
          <NativeSelect
            id="hash-enc"
            size="sm"
            value={encoding}
            onChange={(e) => setEncoding(e.target.value as DigestEncoding)}
          >
            <option value="hex">Hex</option>
            <option value="base64">Base64</option>
          </NativeSelect>
        </div>
      </div>

      <TabsContent value="hash" className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="hash-text">Input text</Label>
            <Textarea
              id="hash-text"
              value={text}
              onChange={(e) => {
                setFileName('');
                setText(e.target.value);
              }}
              rows={5}
            />
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hash-file">Or hash a local file (never uploaded)</Label>
              <Input id="hash-file" type="file" onChange={(e) => void handleFile(e.target.files?.[0])} />
              {fileName && <p className="text-xs text-muted-foreground">Hashed file: {fileName}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hash-verify">Verify expected checksum (optional)</Label>
              <Input
                id="hash-verify"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                placeholder="Paste expected hash to compare..."
                className="font-mono text-xs"
              />
              {trimmedExpected && (
                <Alert variant={matchedAlgo ? 'default' : 'destructive'}>
                  {matchedAlgo ? `Matches ${matchedAlgo} digest.` : 'No digest matches the pasted checksum.'}
                </Alert>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {HASH_ALGOS.map((algo) => {
            const val = digests[algo.id] ?? '';
            return (
              <div key={algo.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{algo.label}</span>
                    <Badge variant="outline">{algo.bits}-bit</Badge>
                    <span className="text-xs text-muted-foreground">{algo.note}</span>
                  </div>
                  <CopyButton value={val} />
                </div>
                <p className="mt-1.5 break-all font-mono text-xs">{val || '...'}</p>
              </div>
            );
          })}
        </div>
      </TabsContent>

      <TabsContent value="hmac" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="hmac-key">Secret key</Label>
            <Input
              id="hmac-key"
              value={hmacKey}
              onChange={(e) => setHmacKey(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hmac-algo">Algorithm</Label>
            <NativeSelect
              id="hmac-algo"
              value={hmacAlgo}
              onChange={(e) => setHmacAlgo(e.target.value as HashAlgo)}
            >
              {HASH_ALGOS.map((a) => (
                <option key={a.id} value={a.id}>
                  HMAC-{a.label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hmac-msg">Message</Label>
          <Textarea id="hmac-msg" value={hmacMsg} onChange={(e) => setHmacMsg(e.target.value)} rows={4} />
        </div>
        <div className="rounded-lg border bg-muted/40 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">HMAC-{hmacAlgo} signature</span>
            <CopyButton value={hmacOut} />
          </div>
          <p className="mt-1.5 break-all font-mono text-xs">{hmacOut || 'Enter a secret key'}</p>
        </div>
      </TabsContent>
    </Tabs>
  );
}
