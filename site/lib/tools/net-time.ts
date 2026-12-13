/** Timestamp conversion and IPv4 CIDR subnet calculator. Pure, no deps. */

export interface TimeView {
  readonly epochSec: number;
  readonly epochMs: number;
  readonly iso: string;
  readonly utc: string;
  readonly ist: string;
  readonly local: string;
  readonly relative: string;
}

export function relativeTime(fromMs: number, nowMs = Date.now()): string {
  const diff = fromMs - nowMs;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const units: readonly [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000_000],
    ['month', 2_628_000_000],
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
    ['second', 1_000],
  ];
  for (const [unit, ms] of units) {
    if (abs >= ms || unit === 'second') {
      return rtf.format(Math.round(diff / ms), unit);
    }
  }
  return 'now';
}

export function parseTimestamp(
  input: string,
  nowMs = Date.now(),
): { readonly ok: boolean; readonly view?: TimeView; readonly error: string } {
  const t = input.trim();
  if (!t) return { ok: false, error: 'Empty timestamp' };
  let ms: number;
  if (/^-?\d+$/.test(t)) {
    const absDigits = t.startsWith('-') ? t.slice(1) : t;
    ms = absDigits.length <= 10 ? Number(t) * 1000 : Number(t);
  } else {
    ms = Date.parse(t);
    if (Number.isNaN(ms)) return { ok: false, error: 'Unparseable date or Unix timestamp' };
  }
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return { ok: false, error: 'Date out of range' };
  const ist = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(d);
  return {
    ok: true,
    error: '',
    view: {
      epochSec: Math.floor(ms / 1000),
      epochMs: ms,
      iso: d.toISOString(),
      utc: d.toUTCString(),
      ist,
      local: d.toLocaleString('en-IN'),
      relative: relativeTime(ms, nowMs),
    },
  };
}

// ---------- IPv4 CIDR Subnet Calculator ----------

export interface SubnetInfo {
  readonly cidr: string;
  readonly ip: string;
  readonly prefix: number;
  readonly mask: string;
  readonly wildcard: string;
  readonly network: string;
  readonly broadcast: string;
  readonly firstHost: string;
  readonly lastHost: string;
  readonly totalAddresses: number;
  readonly usableHosts: number;
  readonly ipClass: string;
  readonly scope: string;
  readonly binaryIp: string;
  readonly binaryMask: string;
}

export function parseIpv4(ip: string): number {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) throw new Error('IPv4 address must have 4 octets');
  let acc = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) throw new Error(`Invalid octet "${part}"`);
    const n = Number(part);
    if (n < 0 || n > 255) throw new Error(`Octet out of range: ${n}`);
    acc = ((acc << 8) | n) >>> 0;
  }
  return acc;
}

export function formatIpv4(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function toBinaryOctets(n: number): string {
  return [24, 16, 8, 0].map((shift) => ((n >>> shift) & 255).toString(2).padStart(8, '0')).join('.');
}

function ipv4Class(ipNum: number): string {
  const first = (ipNum >>> 24) & 255;
  if (first < 128) return 'Class A';
  if (first < 192) return 'Class B';
  if (first < 224) return 'Class C';
  if (first < 240) return 'Class D (Multicast)';
  return 'Class E (Reserved)';
}

function ipv4Scope(ipNum: number): string {
  const o1 = (ipNum >>> 24) & 255;
  const o2 = (ipNum >>> 16) & 255;
  if (o1 === 10) return 'Private (RFC 1918)';
  if (o1 === 172 && o2 >= 16 && o2 <= 31) return 'Private (RFC 1918)';
  if (o1 === 192 && o2 === 168) return 'Private (RFC 1918)';
  if (o1 === 127) return 'Loopback';
  if (o1 === 169 && o2 === 254) return 'Link-local';
  if (o1 === 100 && o2 >= 64 && o2 <= 127) return 'CGNAT (RFC 6598)';
  return 'Public';
}

export function calculateSubnet(input: string): {
  readonly ok: boolean;
  readonly info?: SubnetInfo;
  readonly error: string;
} {
  const trimmed = input.trim();
  const [ipStr, prefixStr] = trimmed.split('/');
  if (!ipStr || prefixStr === undefined) {
    return { ok: false, error: 'Use CIDR format like 192.168.1.0/24' };
  }
  const prefix = Number(prefixStr);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return { ok: false, error: 'Prefix length must be an integer from 0 to 32' };
  }
  try {
    const ipNum = parseIpv4(ipStr);
    const maskNum = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildcardNum = ~maskNum >>> 0;
    const networkNum = (ipNum & maskNum) >>> 0;
    const broadcastNum = (networkNum | wildcardNum) >>> 0;
    const totalAddresses = 2 ** (32 - prefix);
    const usableHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, totalAddresses - 2);
    const firstHostNum = prefix >= 31 ? networkNum : (networkNum + 1) >>> 0;
    const lastHostNum = prefix >= 31 ? broadcastNum : (broadcastNum - 1) >>> 0;

    return {
      ok: true,
      error: '',
      info: {
        cidr: `${formatIpv4(networkNum)}/${prefix}`,
        ip: formatIpv4(ipNum),
        prefix,
        mask: formatIpv4(maskNum),
        wildcard: formatIpv4(wildcardNum),
        network: formatIpv4(networkNum),
        broadcast: formatIpv4(broadcastNum),
        firstHost: formatIpv4(firstHostNum),
        lastHost: formatIpv4(lastHostNum),
        totalAddresses,
        usableHosts,
        ipClass: ipv4Class(ipNum),
        scope: ipv4Scope(ipNum),
        binaryIp: toBinaryOctets(ipNum),
        binaryMask: toBinaryOctets(maskNum),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function splitSubnet(cidr: string, newPrefix: number, limit = 16): string[] {
  const base = calculateSubnet(cidr);
  if (!base.ok || !base.info) return [];
  if (newPrefix <= base.info.prefix || newPrefix > 32) return [];
  const start = parseIpv4(base.info.network);
  const count = Math.min(2 ** (newPrefix - base.info.prefix), limit);
  const step = 2 ** (32 - newPrefix);
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(`${formatIpv4((start + i * step) >>> 0)}/${newPrefix}`);
  }
  return out;
}
