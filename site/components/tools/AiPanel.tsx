'use client';

import { AI_THIRD_PARTY_NOTICE } from '@chirag127/oriz-ai';
import { AiAssist, privacyFor, useAiSettings } from '@chirag127/oriz-ai-settings';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { SparklesIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { getAiClient, getAiSettingsStore } from '@/lib/ai';
import { type AiFeatureId, aiFeature } from '@/lib/ai-features';

interface AiPanelProps {
  /** Feature id from lib/ai-features.ts. It picks the privacy level: the user's choice, never looser than the floor. */
  readonly feature: AiFeatureId;
  /** Heading shown above the prompt box. */
  readonly title: string;
  /** System instruction sent to the AI chain. */
  readonly instruction: string;
  /** Placeholder for the prompt box. */
  readonly placeholder: string;
  /** Button label. */
  readonly label: string;
  /** Called with the final (or streaming) AI text so the tool can fill its own editable field. */
  readonly onResult?: (text: string) => void;
  /** Initial prompt text. */
  readonly initial?: string;
}

/**
 * Optional AI helper: a prompt box plus the shared <AiAssist> button from @chirag127/oriz-ai-settings.
 * Every request goes through the default oz-ai chain at the feature's privacy level.
 * Nothing is sent until the user clicks and accepts the once-per-device consent. No ads render near it.
 */
export function AiPanel({
  feature,
  title,
  instruction,
  placeholder,
  label,
  onResult,
  initial = '',
}: AiPanelProps) {
  const id = useId();
  const settings = useAiSettings(getAiSettingsStore());
  const privacy = privacyFor(settings, feature, aiFeature(feature).floor);
  const [prompt, setPrompt] = useState(initial);
  const [answer, setAnswer] = useState('');

  return (
    <div className="space-y-2 rounded-lg border border-dashed p-4" data-testid="ai-panel">
      <div className="flex items-center gap-2">
        <SparklesIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium">{title}</p>
      </div>
      <Label htmlFor={`${id}-prompt`} className="sr-only">
        {title}
      </Label>
      <Textarea
        id={`${id}-prompt`}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        rows={3}
        className="font-sans"
        placeholder={placeholder}
      />
      <div className="flex flex-wrap items-center gap-2">
        <AiAssist
          client={getAiClient()}
          instruction={instruction}
          privacy={privacy}
          value={prompt}
          label={label}
          disabled={!prompt.trim()}
          onFill={(text) => {
            setAnswer(text);
            onResult?.(text);
          }}
        />
        <a
          href="https://oriz.in/settings/"
          className="text-xs text-muted-foreground underline hover:text-foreground"
        >
          AI settings
        </a>
      </div>
      {answer && !onResult && (
        <Textarea
          aria-label={`${title} answer`}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={6}
        />
      )}
      <p className="text-xs text-muted-foreground">{AI_THIRD_PARTY_NOTICE}</p>
    </div>
  );
}
