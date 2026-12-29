'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Badge } from '@chirag127/oriz-ui/badge';
import { Button } from '@chirag127/oriz-ui/button';
import { Input } from '@chirag127/oriz-ui/input';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/tools/ToolActions';
import { decodeJwt, textToBase64, verifyJwtHmac } from '@/lib/tools/crypto';

// Demo HS256 token, built from its parts so no token literal sits in the source.
// Its signature was made with the demo secret "oriz-demo-secret" (Verify signature accepts it).
const SAMPLE_JWT = [
  textToBase64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), true),
  textToBase64(
    JSON.stringify({ sub: 'user_127', name: 'Chirag', iss: 'oriz.in', iat: 1765400000, exp: 1900000000 }),
    true,
  ),
  '8Ei33nWtrXSpsBdVJ_q4xGFjcEymYCT00kkd9jhs22E',
].join('.');

export default function JwtTool() {
  const [token, setToken] = useState(SAMPLE_JWT);
  const [secret, setSecret] = useState('');
  const [verifyMsg, setVerifyMsg] = useState<{ ok: boolean; note: string } | null>(null);

  const decoded = useMemo(() => decodeJwt(token), [token]);

  const handleVerify = async () => {
    const res = await verifyJwtHmac(token, secret);
    setVerifyMsg(res);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="jwt-input">JWT token</Label>
          <div className="flex gap-1.5">
            <Button type="button" variant="ghost" size="sm" onClick={() => setToken(SAMPLE_JWT)}>
              Sample
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setToken('');
                setVerifyMsg(null);
              }}
            >
              Clear
            </Button>
          </div>
        </div>
        <Textarea
          id="jwt-input"
          value={token}
          onChange={(e) => {
            setToken(e.target.value);
            setVerifyMsg(null);
          }}
          rows={4}
          spellCheck={false}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
        />
      </div>

      {!decoded.ok ? (
        <Alert variant="destructive">{decoded.error}</Alert>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {decoded.alg && <Badge variant="outline">alg: {decoded.alg}</Badge>}
            {decoded.expStatus === 'valid' && <Badge variant="default">{decoded.expNote}</Badge>}
            {decoded.expStatus === 'expired' && <Badge variant="destructive">{decoded.expNote}</Badge>}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="jwt-header">Header</Label>
                <CopyButton value={decoded.header} />
              </div>
              <Textarea id="jwt-header" value={decoded.header} readOnly rows={7} spellCheck={false} />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="jwt-payload">Payload</Label>
                <CopyButton value={decoded.payload} />
              </div>
              <Textarea id="jwt-payload" value={decoded.payload} readOnly rows={7} spellCheck={false} />
            </div>
          </div>

          {decoded.claims.length > 0 && (
            <div className="rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 font-medium">Claim</th>
                    <th className="px-3 py-2 font-medium">Meaning</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono">
                  {decoded.claims.map((c) => (
                    <tr key={c.key}>
                      <td className="px-3 py-1.5 font-semibold">{c.key}</td>
                      <td className="px-3 py-1.5 font-sans text-muted-foreground">{c.label}</td>
                      <td className="px-3 py-1.5 break-all">{c.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-2 rounded-lg border p-4">
            <p className="text-sm font-medium">Verify HMAC signature locally (HS256 / HS384 / HS512)</p>
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="HMAC secret"
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="Enter HMAC secret (stays on device)"
                className="max-w-md font-mono"
              />
              <Button type="button" variant="outline" onClick={() => void handleVerify()} disabled={!secret}>
                Verify signature
              </Button>
            </div>
            {verifyMsg && <Alert variant={verifyMsg.ok ? 'default' : 'destructive'}>{verifyMsg.note}</Alert>}
          </div>
        </>
      )}
    </div>
  );
}
