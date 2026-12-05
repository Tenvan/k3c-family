// @vitest-environment happy-dom
import { Theme } from '@radix-ui/themes';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ValueMeta } from '../lib/valueEdit';
import { ValueField } from './ValueField';

// B-1177/AC-04 und AC-05: Einheit, Bereichsprüfung beim Tippen und Regler neben der Zahl.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

function mount(base: number, meta?: ValueMeta) {
  const onCommit = vi.fn();
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<Theme><ValueField label="Wert x" shown={String(base)} base={base} meta={meta} onCommit={onCommit} /></Theme>));
  return { host, onCommit, input: host.querySelector('input')! };
}

const type = async (el: HTMLInputElement, text: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const press = async (el: Element, key: string) => {
  await act(async () => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
};

describe('ValueField mit Metadaten (B-1177)', () => {
  it('zeigt die Einheit und meldet die Bereichsverletzung beim Tippen, ohne zu übernehmen', async () => {
    const { host, onCommit, input } = mount(3, { unit: 'Gold', min: { value: 0 } });
    expect(host.querySelector('[aria-label="Einheit Wert x"]')?.textContent).toBe('Gold');
    await type(input, '-1');
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('mindestens 0');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await press(input, 'Enter');
    expect(onCommit).not.toHaveBeenCalled();
    await type(input, '0');
    expect(host.querySelector('[role="alert"]')).toBeNull();
    await press(input, 'Enter');
    expect(onCommit).toHaveBeenCalledWith(0);
  });

  it('Regler nur mit Min und Max; er ändert die Zahl und übernimmt', async () => {
    const { host, onCommit, input } = mount(2, { min: { value: 1 }, max: { value: 5 } });
    const thumb = host.querySelector('[aria-label="Regler Wert x"] [role="slider"]')!;
    expect([thumb.getAttribute('aria-valuemin'), thumb.getAttribute('aria-valuemax'), thumb.getAttribute('aria-valuenow')]).toEqual(['1', '5', '2']);
    await press(thumb, 'ArrowRight');
    expect(input.value).toBe('3');
    expect(onCommit).toHaveBeenCalledWith(3);
    await type(input, '9');
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('höchstens 5');
  });

  it('ohne Metadaten wie bisher: keine Einheit, kein Regler, jede Zahl', async () => {
    const { host, onCommit, input } = mount(3);
    expect(host.querySelector('[role="slider"]')).toBeNull();
    expect(host.querySelector('[aria-label="Einheit Wert x"]')).toBeNull();
    await type(input, '-999');
    await press(input, 'Enter');
    expect(onCommit).toHaveBeenCalledWith(-999);
  });

  it('nur eine Grenze: kein Regler', () => {
    const { host } = mount(3, { min: { value: 0 } });
    expect(host.querySelector('[role="slider"]')).toBeNull();
  });
});
