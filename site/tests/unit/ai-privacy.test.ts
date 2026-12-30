import { PROVIDERS, type ProviderId } from '@chirag127/oriz-ai';
import { createAiSettingsStore, createSettingsClient, privacyFor } from '@chirag127/oriz-ai-settings';
import { describe, expect, it, vi } from 'vitest';
import { aiFeature } from '@/lib/ai-features';

const feature = aiFeature('dev-tools.sql-explain');
const request = { messages: [{ role: 'user' as const, content: 'select synthetic' }] };

function fixture(ollamaUrl: string) {
  const store = createAiSettingsStore({ storage: null });
  const enabled = Object.fromEntries(PROVIDERS.map(({ id }) => [id, id === 'ollama' || id === 'gemini'])) as Partial<Record<ProviderId, boolean>>;
  store.update({
    enabled,
    order: ['ollama', 'gemini'],
    ollamaUrl,
    models: { ollama: 'synthetic-model' },
    keys: { gemini: 'synthetic-key' },
  });
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(
    JSON.stringify({ choices: [{ message: { content: 'synthetic answer' } }] }),
    { headers: { 'content-type': 'application/json' } },
  ));
  const client = createSettingsClient(store, { fetch, storage: null, defaultRetries: 0 });
  return { store, fetch, client };
}

describe('SQL explain privacy through settings client', () => {
  it('blocks remote Ollama and logging Gemini at the SQL no-log floor', async () => {
    const { store, fetch, client } = fixture('https://remote.example.invalid');
    try {
      const privacy = privacyFor(store.get(), feature.id, feature.floor);
      expect(privacy).toBe('no-log');
      await expect(client.chat({ ...request, privacy }).text).rejects.toThrow('All AI providers that meet the privacy level failed');
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      client.dispose();
    }
  });

  it('uses loopback Ollama without redirects after a settings change', async () => {
    const { store, fetch, client } = fixture('https://remote.example.invalid');
    try {
      store.update({ ollamaUrl: 'http://127.0.0.1:11434' });
      const privacy = privacyFor(store.get(), feature.id, feature.floor);
      await expect(client.chat({ ...request, privacy }).text).resolves.toBe('synthetic answer');
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0]?.[0]).toBe('http://127.0.0.1:11434/v1/chat/completions');
      expect(fetch.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', redirect: 'error' });
    } finally {
      client.dispose();
    }
  });

  it('honors a stricter user-selected local floor', () => {
    const { store, client } = fixture('http://localhost:11434');
    try {
      store.update({ featurePrivacy: { [feature.id]: 'local' } });
      expect(privacyFor(store.get(), feature.id, feature.floor)).toBe('local');
    } finally {
      client.dispose();
    }
  });
});
