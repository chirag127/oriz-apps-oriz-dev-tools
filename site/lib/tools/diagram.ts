/** Mermaid templates, helpers, lazy renderer, and SVG/PNG export. */

export interface DiagramTemplate {
  readonly id: string;
  readonly label: string;
  readonly kind: 'flowchart' | 'sequence' | 'er' | 'gantt' | 'class';
  readonly code: string;
}

export const DIAGRAM_TEMPLATES: readonly DiagramTemplate[] = [
  {
    id: 'flowchart',
    label: 'Flowchart',
    kind: 'flowchart',
    code: `flowchart TD
    A([Start]) --> B{Input valid?}
    B -- Yes --> C[Process locally]
    B -- No --> D[Show error]
    C --> E[(Save output)]
    D --> F([Done])
    E --> F`,
  },
  {
    id: 'sequence',
    label: 'Sequence',
    kind: 'sequence',
    code: `sequenceDiagram
    participant U as User
    participant B as Browser
    participant W as Worker
    U->>B: Open tool
    B->>W: GET /dev-tools/
    W-->>B: 200 Static HTML
    B-->>U: Ready offline`,
  },
  {
    id: 'er',
    label: 'ER diagram',
    kind: 'er',
    code: `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE_ITEM : contains
    PRODUCT ||--o{ LINE_ITEM : "listed in"
    CUSTOMER {
        int id PK
        string name
        string email
    }
    ORDER {
        int id PK
        date created
    }`,
  },
  {
    id: 'gantt',
    label: 'Gantt',
    kind: 'gantt',
    code: `gantt
    title Release schedule
    dateFormat YYYY-MM-DD
    section Design
    Spec        :done,   s1, 2026-12-01, 4d
    Prototype   :active, s2, after s1, 4d
    section Build
    Implement   :        s3, after s2, 8d
    Verify      :        s4, after s3, 3d`,
  },
  {
    id: 'class',
    label: 'Class',
    kind: 'class',
    code: `classDiagram
    class Tool {
      +String slug
      +run(input) Output
    }
    class Formatter {
      +format(code) String
    }
    class Validator {
      +validate(code) Boolean
    }
    Tool <|-- Formatter
    Tool <|-- Validator`,
  },
];

const KNOWN_HEADERS = new Set([
  'graph',
  'flowchart',
  'sequencediagram',
  'classdiagram',
  'statediagram',
  'statediagram-v2',
  'erdiagram',
  'gantt',
  'pie',
  'journey',
  'gitgraph',
  'mindmap',
  'timeline',
  'quadrantchart',
  'requirementdiagram',
  'c4context',
]);

export function diagramKind(code: string): string {
  const line = code
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith('%%'));
  if (!line) return '';
  return line.split(/\s+/)[0]?.toLowerCase() ?? '';
}

export function looksLikeMermaid(code: string): boolean {
  const kind = diagramKind(code);
  return kind ? KNOWN_HEADERS.has(kind) : false;
}

export function stripMermaidFences(text: string): string {
  const t = text.trim();
  const fence = t.match(/^```(?:mermaid)?\s*\n([\s\S]*?)\n```$/i);
  if (fence?.[1]) return fence[1].trim();
  return t;
}

export function normalizeSvg(svg: string): string {
  return svg.replace(/style="[^"]*max-width:[^"]*"/i, '');
}

export function svgDimensions(svg: string): { w: number; h: number } {
  const wM = svg.match(/\bwidth="([\d.]+)(px)?"/i);
  const hM = svg.match(/\bheight="([\d.]+)(px)?"/i);
  let w = wM?.[1] ? Number.parseFloat(wM[1]) : Number.NaN;
  let h = hM?.[1] ? Number.parseFloat(hM[1]) : Number.NaN;
  if (!Number.isFinite(w) || !Number.isFinite(h)) {
    const vb = svg.match(/viewBox="([\d.\s-]+)"/i);
    if (vb?.[1]) {
      const parts = vb[1].trim().split(/\s+/).map(Number);
      if (parts.length === 4 && parts[2] !== undefined && parts[3] !== undefined) {
        w = parts[2];
        h = parts[3];
      }
    }
  }
  if (!Number.isFinite(w) || w <= 0) w = 800;
  if (!Number.isFinite(h) || h <= 0) h = 600;
  return { w, h };
}

export function svgToBlob(svg: string): Blob {
  return new Blob([normalizeSvg(svg)], { type: 'image/svg+xml;charset=utf-8' });
}

export async function svgToPngBlob(svg: string, scale = 2, bg = '#ffffff'): Promise<Blob> {
  const norm = normalizeSvg(svg);
  const { w, h } = svgDimensions(norm);
  const url = URL.createObjectURL(new Blob([norm], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG failed to load for rasterization'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

type MermaidApi = typeof import('mermaid')['default'];
let mermaidPromise: Promise<MermaidApi> | null = null;
let renderCounter = 0;

async function getMermaid(dark: boolean): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => m.default);
  }
  const api = await mermaidPromise;
  api.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: dark ? 'dark' : 'default',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    flowchart: { htmlLabels: true, curve: 'basis' },
  });
  return api;
}

export async function renderMermaid(code: string, dark = false): Promise<string> {
  const api = await getMermaid(dark);
  await api.parse(code);
  renderCounter += 1;
  const { svg } = await api.render(`oriz-dg-${Date.now()}-${renderCounter}`, code);
  return svg;
}
