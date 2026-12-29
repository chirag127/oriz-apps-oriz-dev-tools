'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import {
  base64ToText,
  bytesToBase64,
  bytesToHex,
  bytesToText,
  hexToBytes,
  textToBase64,
  textToBytes,
} from '@/lib/tools/crypto';

type CodecMode = 'b64' | 'b64url' | 'hex';

export default function Base64Tool() {
  const [mode, setMode] = useState<CodecMode>('b64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('Hello from oriz.in — नमस्ते');
  const [fileOut, setFileOut] = useState('');

  const result = useMemo(() => {
    if (fileOut) return { ok: true, output: fileOut, error: '' };
    if (!input) return { ok: true, output: '', error: '' };
    if (direction === 'encode') {
      if (mode === 'b64') return { ok: true, output: textToBase64(input, false), error: '' };
      if (mode === 'b64url') return { ok: true, output: textToBase64(input, true), error: '' };
      return { ok: true, output: bytesToHex(textToBytes(input)), error: '' };
    }
    if (mode === 'hex') {
      try {
        return { ok: true, output: bytesToText(hexToBytes(input)), error: '' };
      } catch (e) {
        return { ok: false, output: '', error: e instanceof Error ? e.message : String(e) };
      }
    }
    return base64ToText(input);
  }, [input, mode, direction, fileOut]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (mode === 'hex') setFileOut(bytesToHex(bytes));
    else setFileOut(bytesToBase64(bytes, mode === 'b64url'));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="codec-mode">Encoding</Label>
          <NativeSelect
            id="codec-mode"
            value={mode}
            onChange={(e) => {
              setFileOut('');
              setMode(e.target.value as CodecMode);
            }}
          >
            <option value="b64">Base64 (standard)</option>
            <option value="b64url">Base64URL (RFC 4648)</option>
            <option value="hex">Hexadecimal</option>
          </NativeSelect>
        </div>

        <div className="flex gap-1.5">
          <Button
            type="button"
            variant={direction === 'encode' ? 'default' : 'outline'}
            onClick={() => {
              setFileOut('');
              setDirection('encode');
            }}
          >
            Encode
          </Button>
          <Button
            type="button"
            variant={direction === 'decode' ? 'default' : 'outline'}
            onClick={() => {
              setFileOut('');
              setDirection('decode');
            }}
          >
            Decode
          </Button>
        </div>

        {direction === 'encode' && (
          <div className="space-y-1">
            <Label htmlFor="codec-file" className="text-xs text-muted-foreground">
              Or encode a file
            </Label>
            <Input
              id="codec-file"
              type="file"
              className="w-56"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </div>
        )}
      </div>

      {!result.ok && <Alert variant="destructive">{result.error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="codec-in">{direction === 'encode' ? 'Plain text (UTF-8)' : 'Encoded string'}</Label>
          <Textarea
            id="codec-in"
            value={input}
            onChange={(e) => {
              setFileOut('');
              setInput(e.target.value);
            }}
            rows={10}
            spellCheck={false}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="codec-out">
              {direction === 'encode' ? 'Encoded output' : 'Decoded UTF-8 text'}
            </Label>
            <CopyButton value={result.output} />
          </div>
          <Textarea id="codec-out" value={result.output} readOnly rows={10} spellCheck={false} />
        </div>
      </div>
    </div>
  );
}
