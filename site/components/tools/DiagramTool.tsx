'use client';

import { Alert } from '@chirag127/oriz-ui/alert';
import { Button } from '@chirag127/oriz-ui/button';
import { Label } from '@chirag127/oriz-ui/label';
import { Textarea } from '@chirag127/oriz-ui/textarea';
import { useEffect, useRef, useState } from 'react';
import { AiPanel } from '@/components/tools/AiPanel';
import { downloadBlob } from '@/components/tools/ToolActions';
import {
  DIAGRAM_TEMPLATES,
  diagramKind,
  looksLikeMermaid,
  renderMermaid,
  stripMermaidFences,
  svgToBlob,
  svgToPngBlob,
} from '@/lib/tools/diagram';

function prefersDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

export default function DiagramTool() {
  const [code, setCode] = useState(DIAGRAM_TEMPLATES[0]?.code ?? '');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [rendering, setRendering] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!looksLikeMermaid(code)) {
        setError('Start with a Mermaid header such as flowchart TD, sequenceDiagram or erDiagram.');
        return;
      }
      setRendering(true);
      renderMermaid(code, prefersDark())
        .then((out) => {
          setSvg(out);
          setError('');
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
        .finally(() => setRendering(false));
    }, 350);
    return () => window.clearTimeout(timer.current);
  }, [code]);

  const fileBase = `oriz-${diagramKind(code).replace(/[^a-z0-9]/gi, '') || 'diagram'}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {DIAGRAM_TEMPLATES.map((t) => (
          <Button type="button" key={t.id} variant="outline" size="sm" onClick={() => setCode(t.code)}>
            {t.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mermaid-code">Mermaid code</Label>
          <Textarea
            id="mermaid-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={16}
            spellCheck={false}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Preview {rendering ? '(rendering...)' : ''}</p>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!svg}
                onClick={() => downloadBlob(svgToBlob(svg), `${fileBase}.svg`)}
              >
                SVG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!svg}
                onClick={() => {
                  void svgToPngBlob(svg, 2, prefersDark() ? '#0a0a0a' : '#ffffff').then((b) =>
                    downloadBlob(b, `${fileBase}.png`),
                  );
                }}
              >
                PNG 2x
              </Button>
            </div>
          </div>
          <div
            className="flex min-h-80 items-center justify-center overflow-auto rounded-md border bg-background p-3 [&_svg]:h-auto [&_svg]:max-w-full"
            data-testid="mermaid-preview"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Mermaid renders with securityLevel strict
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>

      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <AiPanel
          feature="dev-tools.diagram-draft"
          title="Describe a diagram (optional AI)"
          instruction="You generate Mermaid.js diagrams. Pick the best type (flowchart, sequenceDiagram, erDiagram, classDiagram, gantt, stateDiagram-v2). Reply with only the Mermaid code, no fences, no prose."
          placeholder="For example: user logs in, server checks password, on success show dashboard"
          label="Draft diagram"
          onResult={(answer) => setCode(stripMermaidFences(answer))}
        />
        <AiPanel
          feature="dev-tools.diagram-fix"
          title="Fix a syntax error (optional AI)"
          instruction="You fix Mermaid.js syntax. The user gives broken Mermaid code. Reply with only the corrected Mermaid code, keeping node labels and intent. No fences, no prose."
          placeholder="Paste broken Mermaid code here"
          label="Fix syntax"
          onResult={(answer) => setCode(stripMermaidFences(answer))}
        />
      </div>
    </div>
  );
}
