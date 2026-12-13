/** Deterministic JSON to TypeScript interface/type generator. Pure, no deps. */

export interface JsonToTsOptions {
  readonly rootName?: string;
  readonly useTypeAlias?: boolean;
  readonly exportKeyword?: boolean;
  readonly readonlyProps?: boolean;
}

function toPascalCase(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!cleaned) return 'Item';
  const words = cleaned.split(/\s+/);
  const pascal = words.map((w) => (w[0] ? w[0].toUpperCase() + w.slice(1) : '')).join('');
  return /^[0-9]/.test(pascal) ? `T${pascal}` : pascal;
}

function safePropKey(key: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
}

interface MergedObj {
  readonly kind: 'object';
  readonly fields: Map<string, { type: TsType; optional: boolean }>;
}

type TsType =
  | { readonly kind: 'primitive'; readonly name: 'string' | 'number' | 'boolean' | 'null' | 'unknown' }
  | { readonly kind: 'array'; readonly element: TsType }
  | { readonly kind: 'union'; readonly members: TsType[] }
  | MergedObj;

function inferType(value: unknown): TsType {
  if (value === null) return { kind: 'primitive', name: 'null' };
  if (typeof value === 'string') return { kind: 'primitive', name: 'string' };
  if (typeof value === 'number') return { kind: 'primitive', name: 'number' };
  if (typeof value === 'boolean') return { kind: 'primitive', name: 'boolean' };
  if (Array.isArray(value)) {
    if (value.length === 0) return { kind: 'array', element: { kind: 'primitive', name: 'unknown' } };
    const merged = value.map(inferType).reduce((acc, item) => mergeTypes(acc, item));
    return { kind: 'array', element: merged };
  }
  if (typeof value === 'object') {
    const fields = new Map<string, { type: TsType; optional: boolean }>();
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      fields.set(k, { type: inferType(v), optional: false });
    }
    return { kind: 'object', fields };
  }
  return { kind: 'primitive', name: 'unknown' };
}

function flattenUnion(t: TsType): TsType[] {
  return t.kind === 'union' ? t.members.flatMap(flattenUnion) : [t];
}

function mergeObjects(a: MergedObj, b: MergedObj): MergedObj {
  const fields = new Map<string, { type: TsType; optional: boolean }>();
  const keys = new Set([...a.fields.keys(), ...b.fields.keys()]);
  for (const key of keys) {
    const fa = a.fields.get(key);
    const fb = b.fields.get(key);
    if (fa && fb) {
      fields.set(key, { type: mergeTypes(fa.type, fb.type), optional: fa.optional || fb.optional });
    } else if (fa) {
      fields.set(key, { type: fa.type, optional: true });
    } else if (fb) {
      fields.set(key, { type: fb.type, optional: true });
    }
  }
  return { kind: 'object', fields };
}

function mergeTypes(a: TsType, b: TsType): TsType {
  if (a.kind === 'object' && b.kind === 'object') return mergeObjects(a, b);
  if (a.kind === 'array' && b.kind === 'array') {
    return { kind: 'array', element: mergeTypes(a.element, b.element) };
  }
  if (a.kind === 'primitive' && b.kind === 'primitive' && a.name === b.name) return a;

  const list = [...flattenUnion(a), ...flattenUnion(b)];
  const deduped: TsType[] = [];
  let objAcc: MergedObj | null = null;
  let arrAcc: TsType | null = null;
  const prims = new Set<string>();

  for (const item of list) {
    if (item.kind === 'object') {
      objAcc = objAcc ? mergeObjects(objAcc, item) : item;
    } else if (item.kind === 'array') {
      arrAcc = arrAcc ? mergeTypes(arrAcc, item.element) : item.element;
    } else if (item.kind === 'primitive') {
      if (!prims.has(item.name)) {
        prims.add(item.name);
        deduped.push(item);
      }
    }
  }
  if (objAcc) deduped.push(objAcc);
  if (arrAcc) deduped.push({ kind: 'array', element: arrAcc });
  if (deduped.length === 1 && deduped[0]) return deduped[0];
  return { kind: 'union', members: deduped };
}

export function jsonToTypeScript(
  jsonText: string,
  options: JsonToTsOptions = {},
): {
  readonly ok: boolean;
  readonly code: string;
  readonly error: string;
} {
  if (!jsonText.trim()) return { ok: false, code: '', error: 'Empty JSON input' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (e) {
    return { ok: false, code: '', error: e instanceof Error ? e.message : String(e) };
  }

  const rootName = toPascalCase(options.rootName ?? 'Root');
  const exportPrefix = options.exportKeyword === false ? '' : 'export ';
  const readonlyPrefix = options.readonlyProps ? 'readonly ' : '';
  const useTypeAlias = options.useTypeAlias ?? false;

  const declarations: string[] = [];
  const usedNames = new Set<string>();

  const reserveName = (hint: string): string => {
    const base = toPascalCase(hint);
    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }
    let idx = 2;
    while (usedNames.has(`${base}${idx}`)) idx += 1;
    const unique = `${base}${idx}`;
    usedNames.add(unique);
    return unique;
  };

  const renderType = (t: TsType, nameHint: string): string => {
    if (t.kind === 'primitive') return t.name;
    if (t.kind === 'array') {
      const inner = renderType(t.element, `${nameHint}Item`);
      return t.element.kind === 'union' ? `(${inner})[]` : `${inner}[]`;
    }
    if (t.kind === 'union') {
      return t.members.map((m) => renderType(m, nameHint)).join(' | ');
    }
    const ifaceName = reserveName(nameHint);
    const lines: string[] = [];
    for (const [k, field] of t.fields.entries()) {
      const propType = renderType(field.type, k);
      lines.push(`  ${readonlyPrefix}${safePropKey(k)}${field.optional ? '?' : ''}: ${propType};`);
    }
    if (useTypeAlias) {
      declarations.push(`${exportPrefix}type ${ifaceName} = {\n${lines.join('\n')}\n};`);
    } else {
      declarations.push(`${exportPrefix}interface ${ifaceName} {\n${lines.join('\n')}\n}`);
    }
    return ifaceName;
  };

  const rootType = inferType(parsed);
  if (rootType.kind === 'object') {
    renderType(rootType, rootName);
  } else {
    const typeExpr = renderType(rootType, `${rootName}Item`);
    declarations.push(`${exportPrefix}type ${rootName} = ${typeExpr};`);
  }

  return { ok: true, code: declarations.reverse().join('\n\n'), error: '' };
}
