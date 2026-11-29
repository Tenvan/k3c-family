// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend } from '../../api';
import { buttons, click, unmount, until } from '../testing';
import { mountCatalog, select } from './catalogTesting';

// B-1298/AC-01 (Teileliste) und AC-02 (Knopf; die PNGs prüft der Rust-Test `neu_rendern_mit_echter_cli`).

afterEach(() => {
  unmount();
  vi.restoreAllMocks();
});

async function monarch() {
  const host = await mountCatalog();
  await select(host, 'monarch');
  await until('Teileliste', () => host.querySelector('[data-teile] [data-teil]'));
  return host;
}

describe('Katalog: Einzelteile (B-1298)', () => {
  it('AC-01: jedes Teil mit Elternteil, Lagen und Materialien; Wahl ist aufhebbar', async () => {
    const spec = await backend.assetsGet('monarch');
    const host = await monarch();
    const karten = host.querySelectorAll<HTMLElement>('[data-teile] [data-teil]');
    expect(karten).toHaveLength(spec.teile.length);
    const erste = karten[0];
    expect(erste.textContent).toContain(spec.teile[0].id);
    expect(erste.textContent).toMatch(/Wurzel|an /);
    expect(erste.textContent).toMatch(/\d+ Lagen?/);
    await click(erste);
    expect(erste.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('[data-teil-sicht]')).not.toBeNull();
    await click(erste);
    expect(erste.getAttribute('aria-pressed')).toBe('false');
  });

  it('AC-02: „Nur neu rendern“ ruft das Rendern und meldet die Zahl', async () => {
    const render = vi.spyOn(backend, 'assetsRender');
    const host = await monarch();
    await act(async () => buttons(host, 'Nur neu rendern')[0].click());
    expect(render).toHaveBeenCalledWith('monarch');
    await until('Meldung', () => host.textContent?.includes('12 Bilder gerendert'));
  });
});
