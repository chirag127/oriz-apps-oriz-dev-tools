import { describe, expect, it } from 'vitest';
import {
  base64ToBytes,
  base64ToText,
  bytesToBase64,
  bytesToHex,
  decodeJwt,
  estimateStrength,
  generatePassword,
  hashText,
  hexToBytes,
  hmacSign,
  htmlDecode,
  htmlEncode,
  newUuids,
  textToBase64,
  textToBytes,
  urlDecode,
  urlEncode,
  verifyJwtHmac,
} from '@/lib/tools/crypto';

describe('Codecs, JWT, Hash, HMAC & Passwords', () => {
  it('roundtrips UTF-8 Base64, Base64URL and Hex', () => {
    const sample = 'Hello oriz.in — नमस्ते €';
    const b64 = textToBase64(sample, false);
    expect(base64ToText(b64)).toEqual({ ok: true, output: sample, error: '' });

    const b64u = textToBase64(sample, true);
    expect(b64u).not.toMatch(/[+/=]/);
    expect(base64ToText(b64u).output).toBe(sample);

    const bytes = new Uint8Array([0, 15, 255, 160]);
    expect(bytesToHex(bytes)).toBe('000fffa0');
    expect([...hexToBytes('00 0f ff a0')]).toEqual([0, 15, 255, 160]);
    expect([...base64ToBytes(bytesToBase64(bytes))]).toEqual([0, 15, 255, 160]);
  });

  it('encodes/decodes URLs and HTML entities', () => {
    expect(urlEncode('a&b=c d')).toBe('a%26b%3Dc%20d');
    expect(urlDecode('a%26b%3Dc%20d')).toEqual({ ok: true, output: 'a&b=c d', error: '' });
    expect(urlDecode('%E0%A4%A').ok).toBe(false);

    const escaped = htmlEncode('<a href="x">a & b\'s</a>');
    expect(escaped).toBe('&lt;a href=&quot;x&quot;&gt;a &amp; b&#39;s&lt;/a&gt;');
    expect(htmlDecode(escaped)).toBe('<a href="x">a & b\'s</a>');
  });

  it('decodes and verifies HS256 JWTs locally via WebCrypto', async () => {
    const header = textToBase64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), true);
    const payload = textToBase64(JSON.stringify({ sub: '42', iss: 'oriz.in', exp: 2_000_000_000 }), true);
    const secret = 'test-secret-key';
    const sigB64 = await hmacSign(
      textToBytes(`${header}.${payload}`),
      textToBytes(secret),
      'SHA-256',
      'base64',
    );
    const sig = sigB64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const token = `${header}.${payload}.${sig}`;

    const decoded = decodeJwt(token, 1_700_000_000_000);
    expect(decoded.ok).toBe(true);
    expect(decoded.alg).toBe('HS256');
    expect(decoded.expStatus).toBe('valid');
    expect(decoded.claims.some((c) => c.key === 'sub' && c.value === '42')).toBe(true);

    expect((await verifyJwtHmac(token, secret)).ok).toBe(true);
    expect((await verifyJwtHmac(token, 'wrong')).ok).toBe(false);
    expect(decodeJwt('not-a-jwt').ok).toBe(false);
  });

  it('computes SHA-256 digests matching known test vectors', async () => {
    const emptySha256 = await hashText('', 'SHA-256', 'hex');
    expect(emptySha256).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('generates UUIDs and CSPRNG passwords with strength estimates', () => {
    const ids = newUuids(5);
    expect(ids).toHaveLength(5);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
    const pw = generatePassword({
      length: 24,
      lower: true,
      upper: true,
      digits: true,
      symbols: true,
      noAmbiguous: true,
    });
    expect(pw).toHaveLength(24);
    expect(pw).not.toMatch(/[O0Il1|]/);
    expect(estimateStrength(pw).score).toBeGreaterThanOrEqual(3);
    expect(estimateStrength('').score).toBe(0);
  });
});
