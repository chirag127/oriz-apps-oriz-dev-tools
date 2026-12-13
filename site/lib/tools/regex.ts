/** Live regex execution + deterministic regex token explainer (no AI required). */

export interface RegexMatch {
  readonly match: string;
  readonly index: number;
  readonly end: number;
  readonly groups: readonly string[];
  readonly named: Readonly<Record<string, string>>;
}

export interface RegexResult {
  readonly ok: boolean;
  readonly matches: readonly RegexMatch[];
  readonly error: string;
}

export function runRegex(pattern: string, flags: string, text: string): RegexResult {
  if (!pattern) return { ok: false, matches: [], error: 'Empty pattern' };
  let re: RegExp;
  try {
    const f = flags.includes('g') ? flags : `${flags}g`;
    re = new RegExp(pattern, f);
  } catch (e) {
    return { ok: false, matches: [], error: e instanceof Error ? e.message : String(e) };
  }
  const out: RegexMatch[] = [];
  let guard = 0;
  let m = re.exec(text);
  while (m !== null) {
    const matched = m[0] ?? '';
    out.push({
      match: matched,
      index: m.index,
      end: m.index + matched.length,
      groups: m.slice(1).map((g) => g ?? ''),
      named: { ...(m.groups ?? {}) },
    });
    if (matched === '') re.lastIndex += 1;
    guard += 1;
    if (guard > 50_000) break;
    m = re.exec(text);
  }
  return { ok: true, matches: out, error: '' };
}

export interface RegexTokenNote {
  readonly token: string;
  readonly meaning: string;
}

const ESCAPE_MAP: Record<string, string> = {
  d: 'Any digit (0-9)',
  D: 'Any non-digit character',
  w: 'Any word character (letter, digit, or underscore)',
  W: 'Any non-word character',
  s: 'Any whitespace character (space, tab, newline)',
  S: 'Any non-whitespace character',
  b: 'Word boundary',
  B: 'Non-word boundary',
  n: 'Newline character',
  r: 'Carriage return',
  t: 'Tab character',
};

const FLAG_MAP: Record<string, string> = {
  g: 'Global: find every match in the text',
  i: 'Case-insensitive matching',
  m: 'Multiline: ^ and $ match start/end of each line',
  s: 'DotAll: . also matches newlines',
  u: 'Unicode mode',
};

/** Parse a JavaScript regex pattern into readable token explanations. */
export function explainRegex(
  pattern: string,
  flags = '',
): {
  readonly tokens: readonly RegexTokenNote[];
  readonly flagNotes: readonly RegexTokenNote[];
} {
  const tokens: RegexTokenNote[] = [];
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i] ?? '';
    if (ch === '\\' && i + 1 < pattern.length) {
      const next = pattern[i + 1] ?? '';
      const meaning = ESCAPE_MAP[next] ?? `Literal "${next}"`;
      tokens.push({ token: `\\${next}`, meaning });
      i += 2;
      continue;
    }
    if (ch === '[') {
      let end = i + 1;
      if (pattern[end] === '^') end += 1;
      if (pattern[end] === ']') end += 1;
      while (end < pattern.length && pattern[end] !== ']') {
        if (pattern[end] === '\\') end += 1;
        end += 1;
      }
      const cls = pattern.slice(i, Math.min(end + 1, pattern.length));
      const negated = cls.startsWith('[^');
      const inner = cls.slice(negated ? 2 : 1, cls.endsWith(']') ? -1 : undefined);
      tokens.push({
        token: cls,
        meaning: negated ? `Any character NOT in "${inner}"` : `Any single character from "${inner}"`,
      });
      i = end + 1;
      continue;
    }
    if (ch === '(') {
      const rest = pattern.slice(i);
      const named = rest.match(/^\(\?<([^>]+)>/);
      if (named?.[1]) {
        tokens.push({ token: named[0], meaning: `Start named capturing group "${named[1]}"` });
        i += named[0].length;
        continue;
      }
      if (rest.startsWith('(?:')) {
        tokens.push({ token: '(?:', meaning: 'Start non-capturing group' });
        i += 3;
        continue;
      }
      if (rest.startsWith('(?=')) {
        tokens.push({ token: '(?=', meaning: 'Start positive lookahead' });
        i += 3;
        continue;
      }
      if (rest.startsWith('(?!')) {
        tokens.push({ token: '(?!', meaning: 'Start negative lookahead' });
        i += 3;
        continue;
      }
      if (rest.startsWith('(?<=')) {
        tokens.push({ token: '(?<=', meaning: 'Start positive lookbehind' });
        i += 4;
        continue;
      }
      if (rest.startsWith('(?<!')) {
        tokens.push({ token: '(?<!', meaning: 'Start negative lookbehind' });
        i += 4;
        continue;
      }
      tokens.push({ token: '(', meaning: 'Start capturing group' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ token: ')', meaning: 'End group' });
      i += 1;
      continue;
    }
    if (ch === '{') {
      const quant = pattern.slice(i).match(/^\{(\d+)(,(\d*))?\}(\?)?/);
      if (quant?.[0]) {
        const min = quant[1] ?? '0';
        const hasComma = Boolean(quant[2]);
        const max = quant[3] ?? '';
        const lazy = quant[4] ? ' (lazy)' : '';
        const meaning = !hasComma
          ? `Exactly ${min} times${lazy}`
          : max
            ? `Between ${min} and ${max} times${lazy}`
            : `At least ${min} times${lazy}`;
        tokens.push({ token: quant[0], meaning });
        i += quant[0].length;
        continue;
      }
    }
    if (ch === '^') {
      tokens.push({ token: '^', meaning: 'Start of string (or line with m flag)' });
      i += 1;
      continue;
    }
    if (ch === '$') {
      tokens.push({ token: '$', meaning: 'End of string (or line with m flag)' });
      i += 1;
      continue;
    }
    if (ch === '.') {
      tokens.push({ token: '.', meaning: 'Any character except newline' });
      i += 1;
      continue;
    }
    if (ch === '|') {
      tokens.push({ token: '|', meaning: 'OR (alternation)' });
      i += 1;
      continue;
    }
    if (ch === '*' || ch === '+' || ch === '?') {
      const lazy = pattern[i + 1] === '?';
      const tok = lazy ? `${ch}?` : ch;
      const base =
        ch === '*' ? 'Zero or more times' : ch === '+' ? 'One or more times' : 'Optional (zero or one time)';
      tokens.push({ token: tok, meaning: lazy ? `${base} (lazy)` : base });
      i += lazy ? 2 : 1;
      continue;
    }
    // Group consecutive plain literal characters
    let lit = ch;
    i += 1;
    while (i < pattern.length && !'\\[](){}^$.|*+?'.includes(pattern[i] ?? '')) {
      lit += pattern[i] ?? '';
      i += 1;
    }
    tokens.push({ token: lit, meaning: `Literal text "${lit}"` });
  }

  const flagNotes: RegexTokenNote[] = [...new Set(flags.split(''))]
    .filter((f) => f in FLAG_MAP)
    .map((f) => ({ token: f, meaning: FLAG_MAP[f] ?? f }));

  return { tokens, flagNotes };
}
