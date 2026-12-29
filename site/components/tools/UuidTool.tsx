'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-ui/tabs';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import {
  bytesToBase64,
  bytesToHex,
  estimateStrength,
  generatePassword,
  newUuids,
  randomBytes,
} from '@/lib/tools/crypto';

export default function UuidTool() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [uuids, setUuids] = useState<string[]>([]);

  const [length, setLength] = useState(20);
  const [lower, setLower] = useState(true);
  const [upper, setUpper] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [noAmbiguous, setNoAmbiguous] = useState(true);
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState('');

  const [byteCount, setByteCount] = useState(32);
  const [byteEnc, setByteEnc] = useState<'hex' | 'base64' | 'base64url'>('hex');
  const [secret, setSecret] = useState('');

  const strength = useMemo(() => estimateStrength(password), [password]);
  const uuidText = (uppercase ? uuids.map((u) => u.toUpperCase()) : uuids).join('\n');

  const makePassword = () => {
    try {
      setPwError('');
      setPassword(generatePassword({ length, lower, upper, digits, symbols, noAmbiguous }));
    } catch (e) {
      setPwError(e instanceof Error ? e.message : String(e));
    }
  };

  const makeSecret = () => {
    const bytes = randomBytes(byteCount);
    setSecret(byteEnc === 'hex' ? bytesToHex(bytes) : bytesToBase64(bytes, byteEnc === 'base64url'));
  };

  return (
    <Tabs defaultValue="uuid">
      <TabsList>
        <TabsTrigger value="uuid">UUID v4</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="bytes">Secret bytes</TabsTrigger>
      </TabsList>

      <TabsContent value="uuid" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32 space-y-1">
            <Label htmlFor="uuid-count">How many (1-1000)</Label>
            <Input
              id="uuid-count"
              type="number"
              min={1}
              max={1000}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </div>
          <label className="inline-flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              className="size-4 accent-primary"
            />
            Uppercase
          </label>
          <Button type="button" onClick={() => setUuids(newUuids(count))}>
            Generate UUIDs
          </Button>
          <CopyButton value={uuidText} label="Copy all" size="default" />
        </div>
        <Textarea
          aria-label="Generated UUIDs"
          value={uuidText}
          readOnly
          rows={10}
          placeholder="Click Generate UUIDs..."
        />
      </TabsContent>

      <TabsContent value="password" className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-32 space-y-1">
            <Label htmlFor="pw-length">Length</Label>
            <Input
              id="pw-length"
              type="number"
              min={4}
              max={256}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
            />
          </div>
          {(
            [
              ['Lowercase', lower, setLower],
              ['Uppercase', upper, setUpper],
              ['Digits', digits, setDigits],
              ['Symbols', symbols, setSymbols],
              ['No look-alikes (O0Il1|)', noAmbiguous, setNoAmbiguous],
            ] as const
          ).map(([label, value, set]) => (
            <label key={label} className="inline-flex items-center gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => set(e.target.checked)}
                className="size-4 accent-primary"
              />
              {label}
            </label>
          ))}
          <Button type="button" onClick={makePassword}>
            Generate password
          </Button>
        </div>
        {pwError && <Alert variant="destructive">{pwError}</Alert>}
        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3">
          <p className="min-w-0 break-all font-mono text-sm" data-testid="password-output">
            {password || 'Click Generate password'}
          </p>
          <CopyButton value={password} />
        </div>
        {password && (
          <div className="flex flex-wrap gap-2">
            <Badge variant={strength.score >= 3 ? 'default' : 'destructive'}>{strength.label}</Badge>
            <Badge variant="outline">about {strength.bits} bits of entropy</Badge>
          </div>
        )}
      </TabsContent>

      <TabsContent value="bytes" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32 space-y-1">
            <Label htmlFor="byte-count">Bytes</Label>
            <Input
              id="byte-count"
              type="number"
              min={1}
              max={4096}
              value={byteCount}
              onChange={(e) => setByteCount(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="byte-enc">Encoding</Label>
            <NativeSelect
              id="byte-enc"
              value={byteEnc}
              onChange={(e) => setByteEnc(e.target.value as 'hex' | 'base64' | 'base64url')}
            >
              <option value="hex">Hex</option>
              <option value="base64">Base64</option>
              <option value="base64url">Base64URL</option>
            </NativeSelect>
          </div>
          <Button type="button" onClick={makeSecret}>
            Generate secret
          </Button>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3">
          <p className="min-w-0 break-all font-mono text-xs">{secret || 'Click Generate secret'}</p>
          <CopyButton value={secret} />
        </div>
      </TabsContent>
    </Tabs>
  );
}
