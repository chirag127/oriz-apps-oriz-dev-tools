import type { SqlLanguage } from 'sql-formatter';

export type SqlDialect = 'sql' | 'postgresql' | 'mysql' | 'sqlite' | 'tsql' | 'bigquery';

export const SQL_DIALECTS: readonly { readonly id: SqlDialect; readonly label: string }[] = [
  { id: 'sql', label: 'Standard SQL' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'tsql', label: 'SQL Server (T-SQL)' },
  { id: 'bigquery', label: 'BigQuery' },
];

/** Formats SQL. sql-formatter (about 70 KB gzip) loads only on the first click, to keep the page in budget. */
export async function formatSql(
  input: string,
  dialect: SqlDialect = 'postgresql',
  tabWidth = 2,
): Promise<{ readonly ok: boolean; readonly output: string; readonly error: string }> {
  if (!input.trim()) return { ok: false, output: '', error: 'Empty SQL input' };
  try {
    const { format: formatSqlLib } = await import('sql-formatter');
    const output = formatSqlLib(input, {
      language: dialect as SqlLanguage,
      tabWidth,
      keywordCase: 'upper',
    });
    return { ok: true, output, error: '' };
  } catch (e) {
    return { ok: false, output: '', error: e instanceof Error ? e.message : String(e) };
  }
}

export function minifySql(input: string): string {
  return input
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
