'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Label } from '@chirag127/oriz-ui/label';
import { NativeSelect } from '@chirag127/oriz-ui/native-select';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useState } from 'react';
import { AiPanel } from '@/components/tools/AiPanel';
import { CopyButton } from '@/components/tools/ToolActions';
import { formatSql, minifySql, SQL_DIALECTS, type SqlDialect } from '@/lib/tools/sql';

const SAMPLE = `select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = true and o.created_at > now() - interval '30 days' group by u.id, u.name having count(o.id) > 2 order by orders desc limit 10;`;

export default function SqlTool() {
  const [input, setInput] = useState(SAMPLE);
  const [dialect, setDialect] = useState<SqlDialect>('postgresql');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const runFormat = async () => {
    const res = await formatSql(input, dialect);
    setError(res.error);
    setOutput(res.output);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="sql-dialect">Dialect</Label>
          <NativeSelect
            id="sql-dialect"
            value={dialect}
            onChange={(e) => setDialect(e.target.value as SqlDialect)}
          >
            {SQL_DIALECTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button type="button" onClick={() => void runFormat()}>
          Format SQL
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setError('');
            setOutput(minifySql(input));
          }}
        >
          Minify
        </Button>
      </div>

      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sql-in">SQL input</Label>
          <Textarea
            id="sql-in"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="sql-out">Output</Label>
            <CopyButton value={output} />
          </div>
          <Textarea id="sql-out" value={output} readOnly rows={12} spellCheck={false} />
        </div>
      </div>

      <AiPanel
        feature="dev-tools.sql-explain"
        title="Explain a query or a database error (optional AI)"
        instruction="You are a database tutor. Explain the SQL query or the database error in short plain English: what it does, then any likely bug or fix. Do not invent table data."
        placeholder="Paste a query or an error such as: ERROR: column &quot;orders&quot; does not exist"
        label="Explain"
      />
    </div>
  );
}
