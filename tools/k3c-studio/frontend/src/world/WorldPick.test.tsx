// @vitest-environment happy-dom
import { Theme } from '@radix-ui/themes';
import { selectedText, selectedValue, pickValue } from '@webkit/testing/select';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend, type PicksView } from '../api';
import { PickSelects } from './WorldPick';
import { WorldPage } from './WorldPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
afterEach(() => { act(() => root?.unmount()); root = null; document.body.innerHTML = ''; localStorage.clear(); vi.restoreAllMocks(); });

function mount(node: ReactElement): HTMLElement {
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<Theme>{node}</Theme>));
  return host;
}

async function flush() {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 0)));
}

const picks: PicksView = {
  values: { weather: 'taifun', mount: '', hermit: 'altesAlt' },
  options: { weather: ['taifun', 'flut'], mount: ['camel'], hermit: ['swordsmith'] },
  error: '',
};

// Die drei Auswahlfelder je Art; „keins“ steht vorn, ein unbekannter Bestandswert ist markiert.
describe('Wetter, Reittier, Einsiedler je Welt (SI7.1)', () => {
  it('zeigt je Art ein Feld mit keins, den gültigen IDs und markiert einen unbekannten Bestandswert', () => {
    const host = mount(<PickSelects picks={picks} onChange={() => undefined} />);
    const labels = [...host.querySelectorAll('[aria-label$="wählen"]')].map((el) => el.getAttribute('aria-label'));
    expect(labels).toEqual(['Wetter wählen', 'Reittier wählen', 'Einsiedler wählen']);
    expect(selectedText(host, 'Reittier wählen')).toBe('keins');
    expect(selectedValue(host, 'Einsiedler wählen')).toBe('altesAlt');
    expect(selectedText(host, 'Einsiedler wählen')).toBe('altesAlt (unbekannt)');
  });

  it('B-1003/AC-03: eine Wahl meldet Art und ID, „keins“ meldet den leeren Wert, auch beim ungültigen Bestandswert', async () => {
    const onChange = vi.fn();
    const host = mount(<PickSelects picks={picks} onChange={onChange} />);
    await pickValue(host, 'Reittier wählen', 'camel');
    await pickValue(host, 'Wetter wählen', '');
    await pickValue(host, 'Einsiedler wählen', 'swordsmith');
    expect(onChange.mock.calls).toEqual([['mount', 'camel'], ['weather', ''], ['hermit', 'swordsmith']]);
  });
});

// Die Übersicht der Welt mit dem Mock-Backend: die Wahl geht ans Backend, die Werte werden neu gelesen.
describe('Speichern der Wahl in der Welten-Übersicht (B-1003/AC-03)', () => {
  it('eine Wahl speichert das Feld der gewählten Welt, zeigt den neuen Wert und meldet ihn', async () => {
    const save = vi.spyOn(backend, 'worldSetPick');
    const host = mount(<WorldPage />);
    await flush();
    await pickValue(host, 'Wetter wählen', 'flut');
    await flush();
    expect(save.mock.calls).toEqual([[expect.any(String), 'weather', 'flut']]);
    expect(selectedValue(host, 'Wetter wählen')).toBe('flut');
    expect(host.textContent).toContain('Wetter ist flut');
    await pickValue(host, 'Wetter wählen', '');
    await flush();
    expect(save).toHaveBeenLastCalledWith(expect.any(String), 'weather', '');
    expect(selectedValue(host, 'Wetter wählen')).toBe('');
    expect(host.textContent).toContain('Wetter entfernt');
  });

  it('ein abgelehntes Speichern zeigt die Meldung, der alte Wert bleibt', async () => {
    vi.spyOn(backend, 'worldSetPick').mockResolvedValue({ id: 'standard', warnings: [], error: 'unbekannte ID "flut" für weather' });
    const host = mount(<WorldPage />);
    await flush();
    const before = selectedValue(host, 'Wetter wählen');
    await pickValue(host, 'Wetter wählen', 'flut');
    await flush();
    expect(host.textContent).toContain('unbekannte ID "flut" für weather');
    expect(selectedValue(host, 'Wetter wählen')).toBe(before);
  });
});
