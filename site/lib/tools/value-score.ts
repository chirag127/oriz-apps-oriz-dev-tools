// Multi-factor value score, ported from oriz-screen-watch (src/screen_watch/scorer.py).
//
// Primary (NSE Nifty500 Value 50 style): 4 equal-weight cheapness factors.
//   E/P = 1/PE, B/P = 1/PB, S/P = sales / market cap, DivYld = dividend yield as-is.
// Each factor becomes a cross-sectional population z-score across the pasted universe.
// A stock's average z is the mean of the factor z-scores it has (missing factors are skipped,
// never invented). ValueScore = 1 + z when z > 0, else 1 / (1 - z). Higher means cheaper.
// Alternate (BSE Enhanced Value style): same construction over E/P, B/P and S/P only.
// A stock with no valid factor is dropped from the ranking.

export interface StockRatios {
  readonly ticker: string;
  readonly pe?: number | null;
  readonly pb?: number | null;
  readonly sales?: number | null;
  readonly marketCap?: number | null;
  readonly dividendYield?: number | null;
}

export interface ScoredStock extends StockRatios {
  readonly valueScore: number;
  readonly altValueScore: number | null;
  readonly rank: number;
  readonly altRank: number | null;
}

type Factor = 'ep' | 'bp' | 'sp' | 'div';

const PRIMARY: readonly Factor[] = ['ep', 'bp', 'sp', 'div'];
const ALT: readonly Factor[] = ['ep', 'bp', 'sp'];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function zScores(values: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  const n = values.size;
  if (n === 0) return out;
  let sum = 0;
  for (const v of values.values()) sum += v;
  const mean = sum / n;
  let sq = 0;
  for (const v of values.values()) sq += (v - mean) ** 2;
  const sd = Math.sqrt(sq / n);
  for (const [k, v] of values) out.set(k, sd === 0 ? 0 : (v - mean) / sd);
  return out;
}

export function valueFromAvgZ(avgZ: number): number {
  return avgZ > 0 ? 1 + avgZ : 1 / (1 - avgZ);
}

export function factorYields(row: StockRatios): Partial<Record<Factor, number>> {
  const y: Partial<Record<Factor, number>> = {};
  if (isNum(row.pe) && row.pe > 0) y.ep = 1 / row.pe;
  if (isNum(row.pb) && row.pb > 0) y.bp = 1 / row.pb;
  if (isNum(row.sales) && row.sales > 0 && isNum(row.marketCap) && row.marketCap > 0) {
    y.sp = row.sales / row.marketCap;
  }
  if (isNum(row.dividendYield) && row.dividendYield >= 0) y.div = row.dividendYield;
  return y;
}

function scoreUniverse(rows: readonly StockRatios[], factors: readonly Factor[]): Map<string, number> {
  const yields = new Map(rows.map((r) => [r.ticker, factorYields(r)] as const));
  const z = new Map<Factor, Map<string, number>>();
  for (const f of factors) {
    const vals = new Map<string, number>();
    for (const [t, y] of yields) {
      const v = y[f];
      if (v !== undefined) vals.set(t, v);
    }
    z.set(f, zScores(vals));
  }
  const scores = new Map<string, number>();
  for (const r of rows) {
    const fz: number[] = [];
    for (const f of factors) {
      const v = z.get(f)?.get(r.ticker);
      if (v !== undefined) fz.push(v);
    }
    if (fz.length === 0) continue;
    scores.set(r.ticker, valueFromAvgZ(fz.reduce((a, b) => a + b, 0) / fz.length));
  }
  return scores;
}

const round4 = (v: number): number => Math.round(v * 10_000) / 10_000;

export function scoreStocks(rows: readonly StockRatios[]): ScoredStock[] {
  const primary = scoreUniverse(rows, PRIMARY);
  const alt = scoreUniverse(rows, ALT);
  const scored = rows
    .filter((r) => primary.has(r.ticker))
    .map((r) => ({
      row: r,
      valueScore: round4(primary.get(r.ticker) as number),
      altValueScore: alt.has(r.ticker) ? round4(alt.get(r.ticker) as number) : null,
    }))
    .sort((a, b) => b.valueScore - a.valueScore);
  const altOrder = scored
    .filter((s) => s.altValueScore !== null)
    .sort((a, b) => (b.altValueScore as number) - (a.altValueScore as number));
  const altRank = new Map(altOrder.map((s, i) => [s.row.ticker, i + 1] as const));
  return scored.map((s, i) => ({
    ...s.row,
    valueScore: s.valueScore,
    altValueScore: s.altValueScore,
    rank: i + 1,
    altRank: altRank.get(s.row.ticker) ?? null,
  }));
}

// CSV input: header row with ticker plus any of pe, pb, sales, market_cap, dividend_yield.
// Header matching ignores case, spaces, slashes and underscores. Empty or "-" cells are missing.
const HEADER_MAP: Record<string, keyof StockRatios> = {
  ticker: 'ticker',
  symbol: 'ticker',
  pe: 'pe',
  stockpe: 'pe',
  pb: 'pb',
  pricetobook: 'pb',
  sales: 'sales',
  revenue: 'sales',
  marketcap: 'marketCap',
  mcap: 'marketCap',
  dividendyield: 'dividendYield',
  divyield: 'dividendYield',
  dy: 'dividendYield',
};

export type ParseResult =
  | { readonly ok: true; readonly rows: StockRatios[]; readonly warnings: string[] }
  | { readonly ok: false; readonly error: string };

function parseCell(raw: string): number | null {
  const s = raw.trim().replace(/[,₹%]/g, '');
  if (s === '' || s === '-' || s.toLowerCase() === 'null') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseRatiosCsv(text: string): ParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => l.trim().length > 0 && !l.trimStart().startsWith('#'));
  if (lines.length < 2) return { ok: false, error: 'Add a header row and at least one stock row.' };
  const sep = (lines[0] as string).includes('\t') ? '\t' : ',';
  const header = (lines[0] as string)
    .split(sep)
    .map((h) => HEADER_MAP[h.toLowerCase().replace(/[\s/_.-]+/g, '')] ?? null);
  const tickerCol = header.indexOf('ticker');
  if (tickerCol < 0) return { ok: false, error: 'The header needs a ticker (or symbol) column.' };
  if (!header.some((h) => h && h !== 'ticker')) {
    return {
      ok: false,
      error: 'The header needs at least one of pe, pb, sales, market_cap, dividend_yield.',
    };
  }
  const rows: StockRatios[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  for (const [i, line] of lines.slice(1).entries()) {
    const cells = line.split(sep);
    const ticker = (cells[tickerCol] ?? '').trim().toUpperCase();
    if (!ticker) {
      warnings.push(`Row ${i + 2}: no ticker, skipped.`);
      continue;
    }
    if (seen.has(ticker)) {
      warnings.push(`Row ${i + 2}: duplicate ${ticker}, skipped.`);
      continue;
    }
    seen.add(ticker);
    const row: Record<string, string | number | null> = { ticker };
    header.forEach((key, col) => {
      if (key && key !== 'ticker') row[key] = parseCell(cells[col] ?? '');
    });
    rows.push(row as unknown as StockRatios);
  }
  if (rows.length === 0) return { ok: false, error: 'No stock rows with a ticker were found.' };
  return { ok: true, rows, warnings };
}

export function scoredToCsv(rows: readonly ScoredStock[]): string {
  const head = 'rank,ticker,pe,pb,sales,market_cap,dividend_yield,value_score,alt_rank,alt_value_score';
  const cell = (v: number | null | undefined): string => (isNum(v) ? String(v) : '');
  const body = rows.map((r) =>
    [
      r.rank,
      r.ticker,
      cell(r.pe),
      cell(r.pb),
      cell(r.sales),
      cell(r.marketCap),
      cell(r.dividendYield),
      r.valueScore,
      cell(r.altRank),
      cell(r.altValueScore),
    ].join(','),
  );
  return [head, ...body].join('\n');
}

// Sample universe: the last oriz-screen-watch snapshot (screener.in ratios, 2026-10-02).
// sales was not exposed on those pages, so S/P is missing and scores use E/P, B/P and DivYld.
export const SAMPLE_RATIOS_CSV = `ticker,pe,pb,sales,market_cap,dividend_yield
RECLTD,4.74,0.91,,75771,6.45
PFC,5.17,0.97,,104943,5.83
IOC,6.52,0.9,,185468,6.28
ONGC,6.68,0.84,,279748,5.96
BPCL,8.63,1.37,,130415,5.82
HINDPETRO,57.4,1.23,,73410,7.03
NMDC,8.8,1.94,,65622,4.69
GAIL,12,1.51,,112579,3.21
COALINDIA,13.7,12.54,,259081,6.3
OIL,11.1,1.49,,72221,2.59
ITC,16.8,4.59,,320656,5.67
NTPC,12.9,1.75,,305542,2.86
POWERGRID,15.1,2.38,,236747,3.54
SAIL,15.2,1.23,,72078,1.35
TCS,13.9,8.87,,750753,3.08`;
