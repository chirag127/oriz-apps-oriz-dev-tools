'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useEffect, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import {
  type DigestEncoding,
  HASH_ALGOS,
  type HashAlgo,
  hashBytes,
  hmacSign,
  textToBytes,
} from '@/lib/tools/crypto';

export default function HashTool() {
  const [text, setText] = useState('Hello, Oriz Dev Tools!');
  const [encoding, setEncoding] = useState<DigestEncoding>('hex');
  const [digests, setDigests] = useState<Partial<Record<HashAlgo, string>>>({});
  const [hashStatus, setHashStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [expected, setExpected] = useState('');
  const [file, setFile] = useState<File | null>(null);

  // HMAC state
  const [hmacMsg, setHmacMsg] = useState('payload-to-sign');
  const [hmacKey, setHmacKey] = useState('my-secret-key');
  const [hmacAlgo, setHmacAlgo] = useState<HashAlgo>('SHA-256');
  const [hmacOut, setHmacOut] = useState('');
  const [hmacStatus, setHmacStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('pending');

  useEffect(() => {
    let cancelled = false;
    setDigests({});
    setHashStatus('pending');
    const compute = async () => {
      try {
        const bytes = file ? new Uint8Array(await file.arrayBuffer()) : textToBytes(text);
        if (cancelled) return;
        const pairs = await Promise.all(
          HASH_ALGOS.map(async (a) => [a.id, await hashBytes(bytes, a.id, encoding)] as const),
        );
        if (cancelled) return;
        const next: Partial<Record<HashAlgo, string>> = {};
        for (const [k, v] of pairs) next[k] = v;
        setDigests(next);
        setHashStatus('success');
      } catch {
        if (!cancelled) setHashStatus('error');
      }
    };
    void compute();
    return () => {
      cancelled = true;
    };
  }, [text, file, encoding]);

  useEffect(() => {
    let cancelled = false;
    setHmacOut('');
    if (!hmacKey) {
      setHmacStatus('idle');
      return;
    }
    setHmacStatus('pending');
    void hmacSign(textToBytes(hmacMsg), textToBytes(hmacKey), hmacAlgo, encoding).then(
      (sig) => {
        if (cancelled) return;
        setHmacOut(sig);
        setHmacStatus('success');
      },
      () => {
        if (!cancelled) setHmacStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [hmacMsg, hmacKey, hmacAlgo, encoding]);

  const trimmedExpected = expected.trim();
  const matchedAlgo = trimmedExpected
    ? HASH_ALGOS.find((a) =>
        encoding === 'hex'
          ? digests[a.id]?.toLowerCase() === trimmedExpected.toLowerCase()
          : digests[a.id] === trimmedExpected,
      )?.id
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
                setFile(null);
                setText(e.target.value);
              }}
              rows={5}
            />
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hash-file">Or hash a local file (never uploaded)</Label>
              <Input
                id="hash-file"
                type="file"
                onChange={(e) => {
                  if (e.target.files?.[0]) setFile(e.target.files[0]);
                  e.target.value = '';
                }}
              />
              {file && (
                <p className="text-xs text-muted-foreground">
                  Hashed file: {file.name} ({file.size.toLocaleString()} bytes)
                </p>
              )}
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
              {trimmedExpected && hashStatus === 'success' && (
                <Alert variant={matchedAlgo ? 'default' : 'destructive'}>
                  {matchedAlgo ? `Matches ${matchedAlgo} digest.` : 'No digest matches the pasted checksum.'}
                </Alert>
              )}
            </div>
          </div>
        </div>

        {hashStatus === 'pending' && <p role="status">Calculating digests...</p>}
        {hashStatus === 'error' && (
          <Alert variant="destructive">
            Unable to calculate digests. Edit the text or select the file again to retry.
          </Alert>
        )}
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
                  <CopyButton value={hashStatus === 'success' ? val : ''} />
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
            <CopyButton value={hmacStatus === 'success' ? hmacOut : ''} />
          </div>
          {hmacStatus === 'pending' && <p role="status">Calculating signature...</p>}
          {hmacStatus === 'error' && (
            <Alert variant="destructive">
              Unable to calculate signature. Edit the key, message or algorithm to retry.
            </Alert>
          )}
          <p className="mt-1.5 break-all font-mono text-xs">
            {hmacStatus === 'idle' ? 'Enter a secret key' : hmacOut}
          </p>
        </div>
      </TabsContent>
    </Tabs>
  );
}
