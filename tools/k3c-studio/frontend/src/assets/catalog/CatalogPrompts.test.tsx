// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { backend } from '../../api';
import { buttons, unmount } from '../testing';
import { mountCatalog, select, until } from './catalogTesting';

// B-1296: Der Katalog hat keine Prompt-Kopierknöpfe und keinen Knopf „Im Spiel ansehen“; die Teil-Wahl bleibt (WB1.3).

beforeEach(() => {
  // happy-dom rechnet kein Layout: Bild und Fläche 160×200, Maßstab 1.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 160, height: 200, x: 0, y: 0, right: 160, bottom: 200, toJSON: () => ({}) } as DOMRect);
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { get: () => 160, configurable: true });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { get: () => 200, configurable: true });
});

afterEach(() => {
  unmount();
  vi.restoreAllMocks();
});

/** Katalog mit gewähltem monarch; wartet, bis die Vorschau klickbar ist (B-837). */
async function monarch() {
  const host = await mountCatalog();
  await select(host, 'monarch');
  await until('Vorschau', () => host.querySelector('[data-hit-layer]'));
  return host;
}

async function pick(host: HTMLElement, x: number, y: number) {
  const layer = host.querySelector<HTMLElement>('[data-hit-layer]')!;
  await act(async () => layer.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })));
}

/** Titel aller Vorlagen, die früher am Asset oder am Teil standen. */
const titel = async () => (await backend.assetsPrompts()).filter((p) => p.ort === 'asset' || p.ort === 'teil').map((p) => p.titel);

describe('Katalog ohne Kopierknöpfe (B-1296)', () => {
  it('AC-01: kein Knopf „Im Spiel ansehen“', async () => {
    const host = await monarch();
    expect(buttons(host, 'Im Spiel ansehen')).toHaveLength(0);
  });

  it('AC-02: keine Prompt-Knöpfe am Asset und am gewählten Teil', async () => {
    const vorlagen = await titel();
    expect(vorlagen.length).toBeGreaterThan(0);
    const host = await monarch();
    for (const t of vorlagen) expect(buttons(host, t), t).toHaveLength(0);
    await pick(host, 80, 60);
    await until('Teil kopf gewählt', () => host.querySelector('[data-teil-mark="kopf"]'));
    for (const t of vorlagen) expect(buttons(host, t), t).toHaveLength(0);
  });

  it('Klick daneben hebt die Auswahl auf', async () => {
    const host = await monarch();
    await pick(host, 80, 60);
    await until('Teil gewählt', () => host.querySelector('[data-teil-mark]'));
    await pick(host, 1, 1);
    await until('Auswahl aufgehoben', () => !host.querySelector('[data-teil-mark]'));
  });
});
