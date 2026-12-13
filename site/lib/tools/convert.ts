/** Number base conversions (BigInt 2..36), Unit conversions, and Color conversions (culori + OKLCH). */
import { converter, formatCss, formatHex, formatHsl, formatRgb, parse } from 'culori';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export function parseInBase(input: string, base: number): bigint {
  if (base < 2 || base > 36) throw new Error(`Base must be 2..36, got ${base}`);
  const s = input
    .trim()
    .toLowerCase()
    .replace(/^0[bxo]/, (m) => {
      if (m === '0x' && base === 16) return '';
      if (m === '0b' && base === 2) return '';
      if (m === '0o' && base === 8) return '';
      return m;
    });
  let neg = false;
  let body = s;
  if (body.startsWith('-')) {
    neg = true;
    body = body.slice(1);
  }
  if (!body) throw new Error('Empty number');
  let acc = 0n;
  const b = BigInt(base);
  for (const ch of body) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`Invalid digit "${ch}" for base ${base}`);
    acc = acc * b + BigInt(d);
  }
  return neg ? -acc : acc;
}

export function toBase(value: bigint, base: number): string {
  if (base < 2 || base > 36) throw new Error(`Base must be 2..36, got ${base}`);
  if (value === 0n) return '0';
  const neg = value < 0n;
  let v = neg ? -value : value;
  const b = BigInt(base);
  let out = '';
  while (v > 0n) {
    const rem = Number(v % b);
    out = (DIGITS[rem] ?? '0') + out;
    v /= b;
  }
  return neg ? `-${out}` : out;
}

export interface BaseResult {
  readonly binary: string;
  readonly octal: string;
  readonly decimal: string;
  readonly hex: string;
  readonly custom?: string;
}

export function convertBases(input: string, fromBase: number, customBase = 36): BaseResult {
  const v = parseInBase(input, fromBase);
  return {
    binary: toBase(v, 2),
    octal: toBase(v, 8),
    decimal: toBase(v, 10),
    hex: toBase(v, 16),
    custom: toBase(v, customBase),
  };
}

// ---------- Units ----------

export type UnitCategory = 'length' | 'mass' | 'temperature' | 'data';

export interface UnitDef {
  readonly id: string;
  readonly label: string;
  readonly factor: number;
}

export const UNITS: Record<Exclude<UnitCategory, 'temperature'>, readonly UnitDef[]> = {
  length: [
    { id: 'mm', label: 'Millimeter', factor: 0.001 },
    { id: 'cm', label: 'Centimeter', factor: 0.01 },
    { id: 'm', label: 'Meter', factor: 1 },
    { id: 'km', label: 'Kilometer', factor: 1000 },
    { id: 'in', label: 'Inch', factor: 0.0254 },
    { id: 'ft', label: 'Foot', factor: 0.3048 },
    { id: 'yd', label: 'Yard', factor: 0.9144 },
    { id: 'mi', label: 'Mile', factor: 1609.344 },
    { id: 'nmi', label: 'Nautical mile', factor: 1852 },
  ],
  mass: [
    { id: 'mg', label: 'Milligram', factor: 0.001 },
    { id: 'g', label: 'Gram', factor: 1 },
    { id: 'kg', label: 'Kilogram', factor: 1000 },
    { id: 't', label: 'Metric ton', factor: 1_000_000 },
    { id: 'oz', label: 'Ounce', factor: 28.349523125 },
    { id: 'lb', label: 'Pound', factor: 453.59237 },
    { id: 'st', label: 'Stone', factor: 6350.29318 },
  ],
  data: [
    { id: 'b', label: 'Bit', factor: 0.125 },
    { id: 'B', label: 'Byte', factor: 1 },
    { id: 'KB', label: 'Kilobyte (1000)', factor: 1000 },
    { id: 'KiB', label: 'Kibibyte (1024)', factor: 1024 },
    { id: 'MB', label: 'Megabyte (1000)', factor: 1e6 },
    { id: 'MiB', label: 'Mebibyte (1024)', factor: 1024 ** 2 },
    { id: 'GB', label: 'Gigabyte (1000)', factor: 1e9 },
    { id: 'GiB', label: 'Gibibyte (1024)', factor: 1024 ** 3 },
    { id: 'TB', label: 'Terabyte (1000)', factor: 1e12 },
    { id: 'TiB', label: 'Tebibyte (1024)', factor: 1024 ** 4 },
  ],
};

export const TEMP_UNITS: readonly { readonly id: string; readonly label: string }[] = [
  { id: 'C', label: 'Celsius' },
  { id: 'F', label: 'Fahrenheit' },
  { id: 'K', label: 'Kelvin' },
];

export function convertUnit(
  value: number,
  fromId: string,
  toId: string,
  category: Exclude<UnitCategory, 'temperature'>,
): number {
  const list = UNITS[category];
  const from = list.find((u) => u.id === fromId);
  const to = list.find((u) => u.id === toId);
  if (!from || !to) throw new Error(`Unknown unit ${fromId} -> ${toId}`);
  return (value * from.factor) / to.factor;
}

export function convertTemp(value: number, fromId: string, toId: string): number {
  if (fromId === toId) return value;
  let c: number;
  if (fromId === 'C') c = value;
  else if (fromId === 'F') c = ((value - 32) * 5) / 9;
  else if (fromId === 'K') c = value - 273.15;
  else throw new Error(`Unknown temp unit ${fromId}`);

  if (toId === 'C') return c;
  if (toId === 'F') return (c * 9) / 5 + 32;
  if (toId === 'K') return c + 273.15;
  throw new Error(`Unknown temp unit ${toId}`);
}

// ---------- Color (culori) ----------

export interface ColorResult {
  readonly hex: string;
  readonly rgb: string;
  readonly hsl: string;
  readonly oklch: string;
  readonly swatch: string;
}

const toOklch = converter('oklch');

export function convertColor(input: string): ColorResult {
  const parsed = parse(input.trim());
  if (!parsed) throw new Error(`Unrecognized color: "${input}"`);
  const hex = formatHex(parsed) ?? '#000000';
  const rgb = formatRgb(parsed) ?? 'rgb(0, 0, 0)';
  const hsl = formatHsl(parsed) ?? 'hsl(0, 0%, 0%)';
  const ok = toOklch(parsed);
  const oklch = ok ? formatCss(ok) : 'oklch(0 0 0)';
  return { hex, rgb, hsl, oklch, swatch: hex };
}
