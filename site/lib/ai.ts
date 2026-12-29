'use client';

import { type AiSettingsStore, createAiSettingsStore, createSettingsClient } from '@chirag127/oriz-ai-settings';
import type { AiClient } from '@chirag127/oriz-ai';

let cachedStore: AiSettingsStore | null = null;
let cachedClient: (AiClient & { dispose(): void }) | null = null;

/** Shared browser singleton for @chirag127/oriz-ai-settings store, synced with localStorage. */
export function getAiSettingsStore(): AiSettingsStore {
  if (!cachedStore) {
    cachedStore = createAiSettingsStore();
  }
  return cachedStore;
}

/** Shared browser singleton for @chirag127/oriz-ai client backed by the settings store. */
export function getAiClient(): AiClient {
  if (!cachedClient) {
    cachedClient = createSettingsClient(getAiSettingsStore());
  }
  return cachedClient;
}
