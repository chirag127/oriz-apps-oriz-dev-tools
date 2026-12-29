// @vitest-environment happy-dom
/// <reference lib="es2024.promise" />
import { createHash, createHmac, webcrypto } from 'node:crypto';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HashTool from '@/components/tools/HashTool';
import * as cryptoTools from '@/lib/tools/crypto';

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('crypto', webcrypto);
  // Resolve digest jobs deterministically; crypto.test.ts covers real WebCrypto vectors.
  vi.spyOn(webcrypto.subtle, 'digest').mockImplementation(async (algorithm, data) => {
    const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
    const bytes = ArrayBuffer.isView(data)
      ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      : new Uint8Array(data);
    const result = createHash(name.toLowerCase().replace('-', '')).update(bytes).digest();
    return result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength);
  });
  vi.spyOn(cryptoTools, 'hmacSign').mockImplementation(async (message, key, algorithm, encoding = 'hex') =>
    createHmac(algorithm.toLowerCase().replace('-', ''), key).update(message).digest(encoding),
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(createElement(HashTool)));
  await expectDigest('Hello, Oriz Dev Tools!', 'hex');
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function digest(text: string, encoding: 'hex' | 'base64'): string {
  return createHash('sha256').update(text).digest(encoding);
}

async function expectDigest(text: string, encoding: 'hex' | 'base64'): Promise<void> {
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.querySelector('p.font-mono')?.textContent).toBe(digest(text, encoding));
  });
}

async function selectFile(file: File): Promise<void> {
  const input = container.querySelector<HTMLInputElement>('#hash-file');
  if (!input) throw new Error('Missing file input');
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
}

async function changeValue(selector: string, value: string): Promise<void> {
  const input = container.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(selector);
  if (!input) throw new Error(`Missing ${selector}`);
  const prototype =
    input instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : input instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(input, value);
  await act(async () =>
    input.dispatchEvent(
      new Event(input instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    ),
  );
}

function deferredFile(name: string, text: string): { file: File; resolve: () => void } {
  const { promise, resolve } = Promise.withResolvers<ArrayBuffer>();
  const file = new File([text], name);
  Object.defineProperty(file, 'arrayBuffer', { value: () => promise });
  return { file, resolve: () => resolve(new TextEncoder().encode(text).buffer) };
}

describe('HashTool input ownership and checksum verification', () => {
  it('keeps hashing the selected file after switching output encoding', async () => {
    await selectFile(new File(['synthetic file bytes'], 'fixture.txt'));
    await expectDigest('synthetic file bytes', 'hex');
    await changeValue('#hash-enc', 'base64');
    await expectDigest('synthetic file bytes', 'base64');
    expect(container.textContent).toContain('Hashed file: fixture.txt');
  });

  it('clears obsolete digests while a new file is being read', async () => {
    const pending = deferredFile('pending.txt', 'pending bytes');
    await selectFile(pending.file);
    expect(container.querySelector('p.font-mono')?.textContent).toBe('...');
    await act(async () => pending.resolve());
    await expectDigest('pending bytes', 'hex');
  });

  it('ignores an earlier file read that finishes after the latest selection', async () => {
    const earlier = deferredFile('earlier.txt', 'earlier bytes');
    const latest = deferredFile('latest.txt', 'latest bytes');
    await selectFile(earlier.file);
    await selectFile(latest.file);
    await act(async () => latest.resolve());
    await expectDigest('latest bytes', 'hex');
    await act(async () => earlier.resolve());
    await expectDigest('latest bytes', 'hex');
    expect(container.textContent).toContain('Hashed file: latest.txt');
  });

  it('returns to text hashing and ignores a superseded file read', async () => {
    const pending = deferredFile('pending.txt', 'pending bytes');
    await selectFile(pending.file);
    await changeValue('#hash-text', 'latest text');
    await expectDigest('latest text', 'hex');
    await act(async () => pending.resolve());
    await expectDigest('latest text', 'hex');
    expect(container.textContent).not.toContain('Hashed file:');
  });

  it('does not report a mismatch before the current file digest succeeds', async () => {
    await changeValue('#hash-verify', 'not a checksum');
    const pending = deferredFile('pending.txt', 'pending bytes');
    await selectFile(pending.file);
    expect(container.textContent).toContain('Calculating digests');
    expect(container.textContent).not.toContain('No digest matches');
    await act(async () => pending.resolve());
    await expectDigest('pending bytes', 'hex');
    expect(container.textContent).toContain('No digest matches the pasted checksum.');
  });

  it('presents a failed file read without reporting a checksum mismatch', async () => {
    await changeValue('#hash-verify', 'not a checksum');
    const file = new File(['synthetic'], 'unreadable.txt');
    Object.defineProperty(file, 'arrayBuffer', { value: () => Promise.reject(new Error('read failed')) });
    await selectFile(file);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Unable to calculate digests');
    expect(container.textContent).not.toContain('No digest matches');
    for (const button of container.querySelectorAll<HTMLButtonElement>('button')) {
      if (button.textContent === 'Copy') expect(button.disabled).toBe(true);
    }
    await changeValue('#hash-text', 'recovered text');
    await expectDigest('recovered text', 'hex');
    expect(container.textContent).not.toContain('Unable to calculate digests');
  });

  it('presents a rejected digest without exposing obsolete output or a mismatch', async () => {
    await changeValue('#hash-verify', 'not a checksum');
    vi.mocked(webcrypto.subtle.digest).mockRejectedValueOnce(new Error('digest failed'));
    await changeValue('#hash-text', 'rejected text');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Unable to calculate digests');
    expect(container.textContent).not.toContain(digest('Hello, Oriz Dev Tools!', 'hex'));
    expect(container.textContent).not.toContain('No digest matches');
    for (const button of container.querySelectorAll<HTMLButtonElement>('button')) {
      if (button.textContent === 'Copy') expect(button.disabled).toBe(true);
    }
  });

  it('ignores a superseded file failure after the latest digest succeeds', async () => {
    const { promise, reject } = Promise.withResolvers<ArrayBuffer>();
    const file = new File(['synthetic'], 'superseded.txt');
    Object.defineProperty(file, 'arrayBuffer', { value: () => promise });
    await selectFile(file);
    await changeValue('#hash-text', 'current text');
    await expectDigest('current text', 'hex');
    await act(async () => reject(new Error('obsolete read failure')));
    expect(container.textContent).not.toContain('Unable to calculate digests');
    await expectDigest('current text', 'hex');
  });

  it('compares Base64 case-sensitively but accepts uppercase hex and surrounding whitespace', async () => {
    await changeValue('#hash-enc', 'base64');
    await expectDigest('Hello, Oriz Dev Tools!', 'base64');
    const base64 = digest('Hello, Oriz Dev Tools!', 'base64');
    await changeValue('#hash-verify', `  ${base64}  `);
    expect(container.textContent).toContain('Matches SHA-256 digest.');
    const changedCase = base64.replace(/[a-zA-Z]/, (letter) =>
      letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase(),
    );
    await changeValue('#hash-verify', changedCase);
    expect(container.textContent).toContain('No digest matches the pasted checksum.');
    await changeValue('#hash-enc', 'hex');
    await expectDigest('Hello, Oriz Dev Tools!', 'hex');
    await changeValue('#hash-verify', `  ${digest('Hello, Oriz Dev Tools!', 'hex').toUpperCase()}  `);
    expect(container.textContent).toContain('Matches SHA-256 digest.');
  });
});

async function showHmac(): Promise<HTMLElement> {
  const tab = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
    (button) => button.textContent === 'HMAC Signature',
  );
  if (!tab) throw new Error('Missing HMAC tab');
  await act(async () => {
    tab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    tab.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
    tab.click();
  });
  const panel = container.querySelector('#hmac-msg')?.closest<HTMLElement>('[role="tabpanel"]');
  if (!panel) throw new Error('Missing HMAC panel');
  return panel;
}

function hmacCopy(panel: HTMLElement): HTMLButtonElement {
  const button = Array.from(panel.querySelectorAll<HTMLButtonElement>('button')).find(
    (candidate) => candidate.textContent === 'Copy',
  );
  if (!button) throw new Error('Missing HMAC copy button');
  return button;
}

const initialHmac = createHmac('sha256', 'my-secret-key').update('payload-to-sign').digest('hex');

describe('HashTool HMAC operation state', () => {
  it.each([
    ['key', '#hmac-key', 'another-key'],
    ['message', '#hmac-msg', 'another-message'],
    ['algorithm', '#hmac-algo', 'SHA-512'],
    ['encoding', '#hash-enc', 'base64'],
  ])('clears the previous signature while a changed %s is pending', async (_name, selector, value) => {
    const panel = await showHmac();
    expect(panel.textContent).toContain(initialHmac);
    const { promise, resolve } = Promise.withResolvers<string>();
    vi.mocked(cryptoTools.hmacSign).mockReturnValueOnce(promise);
    await changeValue(selector, value);
    expect(panel.textContent).not.toContain(initialHmac);
    expect(panel.textContent).toContain('Calculating signature');
    expect(hmacCopy(panel).disabled).toBe(true);
    await act(async () => resolve('current-signature'));
    expect(panel.textContent).toContain('current-signature');
    expect(hmacCopy(panel).disabled).toBe(false);
  });

  it('keeps copying disabled after a signing failure and recovers on new input', async () => {
    const panel = await showHmac();
    vi.mocked(cryptoTools.hmacSign).mockRejectedValueOnce(new Error('sign failed'));
    await changeValue('#hmac-key', 'rejected-key');
    expect(panel.querySelector('[role="alert"]')?.textContent).toContain('Unable to calculate signature');
    expect(panel.textContent).not.toContain(initialHmac);
    expect(hmacCopy(panel).disabled).toBe(true);
    await changeValue('#hmac-key', 'recovered-key');
    expect(panel.textContent).not.toContain('Unable to calculate signature');
    expect(hmacCopy(panel).disabled).toBe(false);
  });

  it('ignores superseded signing success and failure while the latest operation is pending', async () => {
    const panel = await showHmac();
    const earlier = Promise.withResolvers<string>();
    const middle = Promise.withResolvers<string>();
    const latest = Promise.withResolvers<string>();
    vi.mocked(cryptoTools.hmacSign)
      .mockReturnValueOnce(earlier.promise)
      .mockReturnValueOnce(middle.promise)
      .mockReturnValueOnce(latest.promise);
    await changeValue('#hmac-msg', 'earlier message');
    await changeValue('#hmac-msg', 'middle message');
    await changeValue('#hmac-msg', 'latest message');
    await act(async () => {
      earlier.resolve('obsolete-signature');
      middle.reject(new Error('obsolete failure'));
    });
    expect(panel.textContent).toContain('Calculating signature');
    expect(panel.textContent).not.toContain('obsolete-signature');
    expect(panel.textContent).not.toContain('Unable to calculate signature');
    expect(hmacCopy(panel).disabled).toBe(true);
    await act(async () => latest.resolve('latest-signature'));
    expect(panel.textContent).toContain('latest-signature');
    expect(hmacCopy(panel).disabled).toBe(false);
  });

  it('invalidates a pending signature when the key is cleared', async () => {
    const panel = await showHmac();
    const { promise, resolve } = Promise.withResolvers<string>();
    vi.mocked(cryptoTools.hmacSign).mockReturnValueOnce(promise);
    await changeValue('#hmac-msg', 'pending message');
    await changeValue('#hmac-key', '');
    await act(async () => resolve('obsolete-signature'));
    expect(panel.textContent).toContain('Enter a secret key');
    expect(panel.textContent).not.toContain('obsolete-signature');
    expect(panel.textContent).not.toContain('Calculating signature');
    expect(hmacCopy(panel).disabled).toBe(true);
  });
});
