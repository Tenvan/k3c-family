// @vitest-environment happy-dom
import { Theme } from '@radix-ui/themes';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import type { WorldValuesView } from '../api';
import { WorldValues } from './WorldValues';

// B-1177/AC-06: Die Werte-Tabelle reicht die Metadaten des Backends an jedes Feld weiter.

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

const values: WorldValuesView = {
  world: 'standard', extends: '', children: [], error: '',
  entries: [
    { file: 'hub', path: ['sites', '0', 'hubLevel'], base: 2, meta: { min: { value: 1 }, max: { value: 5 } } },
    { file: 'economy', path: ['payRangeUnits'], base: 2.5, meta: { unit: 'Units' } },
    { file: 'economy', path: ['plain'], base: 4 },
  ],
};

describe('Werte-Tabelle mit Metadaten (B-1177)', () => {
  it('zeigt Einheit und Regler nur an den Feldern, die sie haben', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root!.render(<Theme><WorldValues values={values} onSet={() => {}} /></Theme>));
    expect(host.querySelector('[aria-label="Einheit Wert payRangeUnits"]')?.textContent).toBe('Units');
    expect([...host.querySelectorAll('[aria-label^="Regler "]')].map((s) => s.getAttribute('aria-label'))).toEqual(['Regler Wert sites.0.hubLevel']);
    expect(host.querySelector('[aria-label="Einheit Wert plain"]')).toBeNull();
  });
});
