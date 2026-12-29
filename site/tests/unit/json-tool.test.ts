// @vitest-environment happy-dom
/// <reference lib="es2024.promise" />
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JsonTool from '@/components/tools/JsonTool';
import { repairJson } from '@/lib/tools/json-repair';

let container: HTMLDivElement;
let root: Root | null;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.resetModules();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(createElement(JsonTool)));
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  container.remove();
  vi.doUnmock('@/lib/tools/json-repair');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function changeValue(selector: string, value: string): Promise<void> {
  const element = container.querySelector<HTMLTextAreaElement | HTMLSelectElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  const prototype =
    element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(element, value);
  await act(async () =>
    element.dispatchEvent(
      new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    ),
  );
}

async function click(label: string): Promise<void> {
  const button = [...container.querySelectorAll('button')].find(
    (element) => element.textContent?.trim() === label,
  );
  if (!button) throw new Error(`Missing button ${label}`);
  await act(async () => button.click());
}

function value(selector: string): string {
  const element = container.querySelector<HTMLTextAreaElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element.value;
}

function delayedRepair() {
  const gate = Promise.withResolvers<{ repairJson: typeof repairJson }>();
  const repair = vi.fn(repairJson);
  vi.doMock('@/lib/tools/json-repair', () => gate.promise);
  return {
    repair,
    resolve: async () =>
      act(async () => {
        gate.resolve({ repairJson: repair });
        await vi.dynamicImportSettled();
      }),
    reject: async () =>
      act(async () => {
        gate.reject(new Error('load failed'));
        await vi.dynamicImportSettled();
      }),
  };
}

describe('JSON repair lazy loading', () => {
  it('repairs the clicked input using the selected indent', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', "{fruit: 'pear',}");
    await changeValue('#json-indent', '4');
    await click('Repair JSON');
    expect(value('#json-input')).toBe("{fruit: 'pear',}");
    await pending.resolve();
    expect(pending.repair).toHaveBeenCalledWith("{fruit: 'pear',}", 4);
    expect(value('#json-input')).toBe('{\n    "fruit": "pear"\n}');
    expect(value('#json-output')).toBe('{\n    "fruit": "pear"\n}');
    expect(container.textContent).toContain('Repaired malformed JSON');
    await click('Infer Schema');
    expect(JSON.parse(value('#json-output'))).toMatchObject({
      type: 'object',
      properties: { fruit: { type: 'string' } },
    });
  });

  it('does not overwrite edits made while repair is loading', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{old: 1,}');
    await click('Repair JSON');
    await changeValue('#json-input', '{"new":2}');
    await pending.resolve();
    expect(pending.repair).not.toHaveBeenCalled();
    expect(value('#json-input')).toBe('{"new":2}');
    expect(value('#json-output')).toBe('');
  });

  it('does not apply a repair after the indent changes', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{a: 1,}');
    await click('Repair JSON');
    await changeValue('#json-indent', '4');
    await pending.resolve();
    expect(pending.repair).not.toHaveBeenCalled();
    expect(value('#json-input')).toBe('{a: 1,}');
    expect(value('#json-output')).toBe('');
  });

  it('does not overwrite a later action', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{"a":1}');
    await click('Repair JSON');
    await click('Infer Schema');
    const schema = value('#json-output');
    expect(JSON.parse(schema)).toMatchObject({ type: 'object', properties: { a: { type: 'integer' } } });
    await pending.resolve();
    expect(pending.repair).not.toHaveBeenCalled();
    expect(value('#json-output')).toBe(schema);
    expect(container.textContent).toContain('Inferred JSON Schema');
  });

  it('only applies the latest repair request', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{first: 1,}');
    await click('Repair JSON');
    await changeValue('#json-input', '{second: 2,}');
    await click('Repair JSON');
    await pending.resolve();
    expect(pending.repair).toHaveBeenCalledTimes(1);
    expect(pending.repair).toHaveBeenCalledWith('{second: 2,}', 2);
    expect(JSON.parse(value('#json-output'))).toEqual({ second: 2 });
  });

  it('ignores a load failure from a superseded action', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{"a":1}');
    await click('Repair JSON');
    await click('Infer Schema');
    const schema = value('#json-output');
    await pending.reject();
    expect(value('#json-input')).toBe('{"a":1}');
    expect(value('#json-output')).toBe(schema);
    expect(container.textContent).toContain('Inferred JSON Schema');
    expect(container.textContent).not.toContain('Could not load JSON repair');
  });

  it('preserves input after a load failure and allows another attempt', async () => {
    vi.doMock('@/lib/tools/json-repair', async () => {
      throw new Error('load failed');
    });
    await changeValue('#json-input', '{retry: 1,}');
    await click('Repair JSON');
    await act(async () => vi.dynamicImportSettled());
    expect(container.textContent).toContain('Could not load JSON repair');
    expect(value('#json-input')).toBe('{retry: 1,}');
    expect(value('#json-output')).toBe('');
    vi.doUnmock('@/lib/tools/json-repair');
    vi.resetModules();
    await click('Repair JSON');
    await vi.waitFor(() => expect(value('#json-output')).toBe('{\n  "retry": 1\n}'));
    expect(container.textContent).not.toContain('Could not load JSON repair');
  });

  it('preserves malformed input if repair fails', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '');
    await click('Repair JSON');
    await pending.resolve();
    expect(value('#json-input')).toBe('');
    expect(value('#json-output')).toBe('');
    expect(container.textContent).toContain('Empty input');
  });

  it('does not invoke repair or update state after unmount', async () => {
    const pending = delayedRepair();
    await changeValue('#json-input', '{a: 1,}');
    await click('Repair JSON');
    await act(async () => root?.unmount());
    root = null;
    await pending.resolve();
    expect(pending.repair).not.toHaveBeenCalled();
    expect(container.textContent).toBe('');
  });
});
