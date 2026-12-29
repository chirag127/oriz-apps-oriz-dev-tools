import { jsonrepair } from 'jsonrepair';

/** Deterministic repair of malformed JSON (trailing commas, single quotes, unquoted keys, comments). */
export function repairJson(input: string, indent = 2): { ok: boolean; output: string; error: string } {
  if (!input.trim()) return { ok: false, output: '', error: 'Empty input' };
  try {
    const repaired = jsonrepair(input);
    const parsed: unknown = JSON.parse(repaired);
    return { ok: true, output: JSON.stringify(parsed, null, indent), error: '' };
  } catch (e) {
    return { ok: false, output: '', error: e instanceof Error ? e.message : String(e) };
  }
}
