import type { AiFeature } from '@chirag127/oriz-ai-settings';

/**
 * Every AI feature in Oriz Dev Tools, for the privacy-per-feature list on the shared settings page.
 * The floor is the loosest privacy level the app allows; the user can only make it stricter.
 * SQL explain gets `no-log`: real queries and database errors often carry customer rows, emails or keys,
 * so services that may log prompts (gpt4free, GrexLabs) are skipped for it.
 */
export const AI_FEATURES = [
  { id: 'dev-tools.regex-draft', label: 'Dev Tools: draft a regex from plain words' },
  { id: 'dev-tools.cron-draft', label: 'Dev Tools: plain words to cron' },
  { id: 'dev-tools.sql-explain', label: 'Dev Tools: explain a SQL query or database error', floor: 'no-log' },
  { id: 'dev-tools.diagram-draft', label: 'Dev Tools: describe a Mermaid diagram' },
  { id: 'dev-tools.diagram-fix', label: 'Dev Tools: fix Mermaid syntax' },
] as const satisfies readonly AiFeature[];

export type AiFeatureId = (typeof AI_FEATURES)[number]['id'];

export function aiFeature(id: AiFeatureId): AiFeature {
  const found = AI_FEATURES.find((f) => f.id === id);
  if (!found) throw new TypeError(`Unknown AI feature: ${id}`);
  return found;
}
