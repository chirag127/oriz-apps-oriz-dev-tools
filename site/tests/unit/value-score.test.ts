import { describe, expect, it } from 'vitest';
import {
  parseRatiosCsv,
  SAMPLE_RATIOS_CSV,
  scoredToCsv,
  scoreStocks,
  valueFromAvgZ,
  zScores,
} from '@/lib/tools/value-score';

describe('Value score (ported from oriz-screen-watch)', () => {
  it('uses the population z-score formula', () => {
    const zs = zScores(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
    );
    const sd = Math.sqrt(2 / 3);
    expect(zs.get('a')).toBeCloseTo(-1 / sd, 12);
    expect(zs.get('b')).toBe(0);
    expect(zs.get('c')).toBeCloseTo(1 / sd, 12);
    expect(
      zScores(
        new Map([
          ['a', 5],
          ['b', 5],
        ]),
      ),
    ).toEqual(
      new Map([
        ['a', 0],
        ['b', 0],
      ]),
    );
  });

  it('applies the NSE Value 50 transform', () => {
    expect(valueFromAvgZ(0.5)).toBe(1.5);
    expect(valueFromAvgZ(2)).toBe(3);
    expect(valueFromAvgZ(-1)).toBe(0.5);
    expect(valueFromAvgZ(0)).toBe(1);
  });

  it('ranks the cheaper stock first and gives every row an alt rank', () => {
    const out = scoreStocks([
      { ticker: 'CHEAP', pe: 5, pb: 0.8, sales: 900, marketCap: 1000, dividendYield: 6 },
      { ticker: 'MID', pe: 20, pb: 3, sales: 500, marketCap: 1000, dividendYield: 2 },
      { ticker: 'RICH', pe: 60, pb: 12, sales: 100, marketCap: 1000, dividendYield: 0 },
    ]);
    const by = Object.fromEntries(out.map((r) => [r.ticker, r]));
    expect(by.CHEAP?.rank).toBe(1);
    expect(by.RICH?.rank).toBe(3);
    expect(by.CHEAP?.valueScore).toBeGreaterThan(by.RICH?.valueScore ?? 0);
    expect(out.every((r) => r.altRank !== null)).toBe(true);
  });

  it('averages over available factors and drops rows with none', () => {
    const out = scoreStocks([
      { ticker: 'NODIV', pe: 8, pb: 1, sales: 700, marketCap: 1000, dividendYield: null },
      { ticker: 'FULL', pe: 8, pb: 1, sales: 700, marketCap: 1000, dividendYield: 3 },
      { ticker: 'LOSS', pe: -5, pb: -1, sales: 0, marketCap: 0, dividendYield: null },
    ]);
    expect(out.map((r) => r.ticker).sort()).toEqual(['FULL', 'NODIV']);
  });

  it('reproduces the last screen-watch snapshot from the sample CSV', () => {
    const parsed = parseRatiosCsv(SAMPLE_RATIOS_CSV);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.rows).toHaveLength(15);
    const out = scoreStocks(parsed.rows);
    const by = Object.fromEntries(out.map((r) => [r.ticker, r]));
    expect(out[0]?.ticker).toBe('RECLTD');
    expect(by.RECLTD?.valueScore).toBeCloseTo(2.4541, 3);
    expect(by.RECLTD?.altValueScore).toBeCloseTo(2.6725, 3);
    expect(by.IOC?.rank).toBe(3);
    expect(by.IOC?.altRank).toBe(4);
    expect(by.TCS?.rank).toBe(15);
    expect(by.COALINDIA?.altRank).toBe(15);
  });

  it('parses CSV and TSV headers loosely and reports bad input', () => {
    const tsv = parseRatiosCsv('Symbol\tStock P/E\tDividend Yield\nabc\t10\t2%\nabc\t11\t1\n\t9\t1');
    expect(tsv.ok).toBe(true);
    if (tsv.ok) {
      expect(tsv.rows).toEqual([{ ticker: 'ABC', pe: 10, dividendYield: 2 }]);
      expect(tsv.warnings).toHaveLength(2);
    }
    expect(parseRatiosCsv('ticker,pe').ok).toBe(false);
    expect(parseRatiosCsv('pe,pb\n1,2').ok).toBe(false);
    expect(parseRatiosCsv('ticker,foo\nA,1').ok).toBe(false);
  });

  it('exports ranked rows as CSV', () => {
    const csv = scoredToCsv(scoreStocks([{ ticker: 'A', pe: 10 }]));
    expect(csv.split('\n')).toEqual([
      'rank,ticker,pe,pb,sales,market_cap,dividend_yield,value_score,alt_rank,alt_value_score',
      '1,A,10,,,,,1,1,1',
    ]);
  });
});
