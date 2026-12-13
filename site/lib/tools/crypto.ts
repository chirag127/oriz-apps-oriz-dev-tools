/** Byte/text codecs, JWT decoder, WebCrypto hashing/HMAC, UUID & CSPRNG passwords. */

const HEX = '0123456789abcdef';

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) {
    out += (HEX[b >> 4] ?? '0') + (HEX[b & 15] ?? '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, '').toLowerCase();
  if (clean.length % 2 !== 0) throw new Error('Hex length must be even');
  if (!/^[0-9a-f]*$/.test(clean)) throw new Error('Invalid hex character');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function textToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function bytesToText(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export function base64ToBytes(b64: string): Uint8Array {
  let s = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4;
  if (pad) s += '='.repeat(4 - pad);
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function textToBase64(text: string, urlSafe = false): string {
  return bytesToBase64(textToBytes(text), urlSafe);
}

export function base64ToText(b64: string): { ok: boolean; output: string; error: string } {
  try {
    return { ok: true, output: bytesToText(base64ToBytes(b64)), error: '' };
  } catch (e) {
    return { ok: false, output: '', error: `Invalid Base64: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export function urlEncode(input: string): string {
  return encodeURIComponent(input);
}

export function urlDecode(input: string): { ok: boolean; output: string; error: string } {
  try {
    return { ok: true, output: decodeURIComponent(input), error: '' };
  } catch (e) {
    return { ok: false, output: '', error: e instanceof Error ? e.message : String(e) };
  }
}

const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function htmlEncode(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => HTML_ESCAPE[ch] ?? ch);
}

export function htmlDecode(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// ---------- JWT ----------

export interface JwtClaimNote {
  readonly key: string;
  readonly label: string;
  readonly value: string;
}

export interface JwtParts {
  readonly ok: boolean;
  readonly header: string;
  readonly payload: string;
  readonly signature: string;
  readonly alg: string;
  readonly error: string;
  readonly expStatus: 'none' | 'valid' | 'expired';
  readonly expNote: string;
  readonly claims: readonly JwtClaimNote[];
}

export function decodeJwt(token: string, nowMs = Date.now()): JwtParts {
  const empty: JwtParts = {
    ok: false,
    header: '',
    payload: '',
    signature: '',
    alg: '',
    error: '',
    expStatus: 'none',
    expNote: '',
    claims: [],
  };
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return { ...empty, error: 'Not a JWT: expected 3 dot-separated segments' };
  }
  const [hSeg, pSeg, sigSeg] = parts;
  if (!hSeg || !pSeg || sigSeg === undefined) {
    return { ...empty, error: 'JWT segments cannot be empty' };
  }
  try {
    const headerObj = JSON.parse(bytesToText(base64ToBytes(hSeg))) as Record<string, unknown>;
    const payloadObj = JSON.parse(bytesToText(base64ToBytes(pSeg))) as Record<string, unknown>;
    const header = JSON.stringify(headerObj, null, 2);
    const payload = JSON.stringify(payloadObj, null, 2);
    const alg = typeof headerObj.alg === 'string' ? headerObj.alg : '';

    let expStatus: JwtParts['expStatus'] = 'none';
    let expNote = '';
    if (typeof payloadObj.exp === 'number') {
      const expMs = payloadObj.exp * 1000;
      expStatus = expMs < nowMs ? 'expired' : 'valid';
      expNote =
        expMs < nowMs
          ? `Expired at ${new Date(expMs).toISOString()}`
          : `Valid until ${new Date(expMs).toISOString()}`;
    }

    const claims: JwtClaimNote[] = [];
    const dateClaim = (key: string, label: string): void => {
      const v = payloadObj[key];
      if (typeof v === 'number') {
        claims.push({ key, label, value: `${v} (${new Date(v * 1000).toISOString()})` });
      }
    };
    const strClaim = (key: string, label: string): void => {
      const v = payloadObj[key];
      if (typeof v === 'string' || Array.isArray(v)) {
        claims.push({ key, label, value: Array.isArray(v) ? v.join(', ') : v });
      }
    };
    strClaim('iss', 'Issuer');
    strClaim('sub', 'Subject');
    strClaim('aud', 'Audience');
    dateClaim('iat', 'Issued at');
    dateClaim('nbf', 'Not before');
    dateClaim('exp', 'Expires at');

    return { ok: true, header, payload, signature: sigSeg, alg, error: '', expStatus, expNote, claims };
  } catch (e) {
    return { ...empty, error: `Decode failed: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function verifyJwtHmac(token: string, secret: string): Promise<{ ok: boolean; note: string }> {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { ok: false, note: 'Token must have 3 segments' };
  }
  const decoded = decodeJwt(token);
  if (!decoded.ok) return { ok: false, note: decoded.error };
  const algoMap: Record<string, HashAlgo> = {
    HS256: 'SHA-256',
    HS384: 'SHA-384',
    HS512: 'SHA-512',
  };
  const hash = algoMap[decoded.alg];
  if (!hash) return { ok: false, note: `Algorithm "${decoded.alg || 'unknown'}" is not HS256/384/512` };

  const data = textToBytes(`${parts[0]}.${parts[1]}`);
  const key = await crypto.subtle.importKey(
    'raw',
    textToBytes(secret) as unknown as BufferSource,
    { name: 'HMAC', hash },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, data as unknown as BufferSource);
  const expected = bytesToBase64(new Uint8Array(sigBuf), true);
  const match = expected === parts[2];
  return {
    ok: match,
    note: match ? `Valid ${decoded.alg} signature` : `Signature mismatch for ${decoded.alg}`,
  };
}

// ---------- Hash & HMAC ----------

export type HashAlgo = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export type DigestEncoding = 'hex' | 'base64';

export const HASH_ALGOS: readonly {
  readonly id: HashAlgo;
  readonly label: string;
  readonly bits: number;
  readonly note: string;
}[] = [
  { id: 'SHA-256', label: 'SHA-256', bits: 256, note: 'Default choice. Collision-resistant and ubiquitous.' },
  { id: 'SHA-512', label: 'SHA-512', bits: 512, note: 'Wider 512-bit digest; fast on 64-bit CPUs.' },
  {
    id: 'SHA-384',
    label: 'SHA-384',
    bits: 384,
    note: 'Truncated SHA-512; resists length-extension attacks.',
  },
  { id: 'SHA-1', label: 'SHA-1', bits: 160, note: 'Legacy checksums only. Do not use for security.' },
];

export function encodeDigest(buf: ArrayBuffer, enc: DigestEncoding): string {
  const bytes = new Uint8Array(buf);
  return enc === 'hex' ? bytesToHex(bytes) : bytesToBase64(bytes);
}

export async function hashBytes(
  data: Uint8Array,
  algo: HashAlgo,
  enc: DigestEncoding = 'hex',
): Promise<string> {
  const digest = await crypto.subtle.digest(algo, data as unknown as BufferSource);
  return encodeDigest(digest, enc);
}

export async function hashText(text: string, algo: HashAlgo, enc: DigestEncoding = 'hex'): Promise<string> {
  return hashBytes(textToBytes(text), algo, enc);
}

export async function hmacSign(
  message: Uint8Array,
  key: Uint8Array,
  algo: HashAlgo,
  enc: DigestEncoding = 'hex',
): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key as unknown as BufferSource,
    { name: 'HMAC', hash: algo },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, message as unknown as BufferSource);
  return encodeDigest(sig, enc);
}

// ---------- UUID & CSPRNG Passwords ----------

export function newUuid(): string {
  return crypto.randomUUID();
}

export function newUuids(count: number): string[] {
  const n = Math.max(1, Math.min(Math.floor(count), 1000));
  return Array.from({ length: n }, () => crypto.randomUUID());
}

export function randomBytes(n: number): Uint8Array {
  const clamped = Math.max(1, Math.min(Math.floor(n), 4096));
  const out = new Uint8Array(clamped);
  crypto.getRandomValues(out);
  return out;
}

export interface PasswordOpts {
  readonly length: number;
  readonly lower: boolean;
  readonly upper: boolean;
  readonly digits: boolean;
  readonly symbols: boolean;
  readonly noAmbiguous?: boolean;
}

const CHAR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
} as const;

const AMBIGUOUS = new Set('O0Il1|'.split(''));

export function buildPool(opts: PasswordOpts): string {
  let pool = '';
  if (opts.lower) pool += CHAR_SETS.lower;
  if (opts.upper) pool += CHAR_SETS.upper;
  if (opts.digits) pool += CHAR_SETS.digits;
  if (opts.symbols) pool += CHAR_SETS.symbols;
  if (opts.noAmbiguous) pool = [...pool].filter((c) => !AMBIGUOUS.has(c)).join('');
  return pool;
}

function randIndex(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let x = 0;
  do {
    crypto.getRandomValues(buf);
    x = buf[0] ?? 0;
  } while (x >= limit);
  return x % max;
}

export function generatePassword(opts: PasswordOpts): string {
  const pool = buildPool(opts);
  if (!pool) throw new Error('Select at least one character set');
  if (opts.length < 1) throw new Error('Length must be at least 1');
  let out = '';
  for (let i = 0; i < opts.length; i += 1) {
    out += pool[randIndex(pool.length)] ?? '';
  }
  return out;
}

export interface PasswordStrength {
  readonly bits: number;
  readonly score: 0 | 1 | 2 | 3 | 4;
  readonly label: 'very weak' | 'weak' | 'fair' | 'strong' | 'very strong';
}

function observedPool(pw: string): number {
  let n = 0;
  if (/[a-z]/.test(pw)) n += 26;
  if (/[A-Z]/.test(pw)) n += 26;
  if (/[0-9]/.test(pw)) n += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) n += 33;
  return n || 1;
}

export function estimateStrength(pw: string): PasswordStrength {
  if (!pw) return { bits: 0, score: 0, label: 'very weak' };
  const unique = new Set(pw).size;
  const effLen = Math.min(pw.length, unique * 1.5);
  const bits = Math.round(effLen * Math.log2(observedPool(pw)));
  const score: PasswordStrength['score'] = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 90 ? 3 : 4;
  const labels = ['very weak', 'weak', 'fair', 'strong', 'very strong'] as const;
  return { bits, score, label: labels[score] };
}
