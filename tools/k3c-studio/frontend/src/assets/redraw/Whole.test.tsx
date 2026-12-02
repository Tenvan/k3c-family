// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend } from '../../api';
import { mountCatalog, select } from '../catalog/catalogTesting';
import { buttons, click, unmount, until } from '../testing';
import { pickValue } from '@webkit/testing/select';
import { act } from 'react';

// B-1313/AC-03 und AC-04: neue Figur und Komplett-Umbau, Modellwahl Claude CLI; das Backend prüfen die Rust-Tests.

afterEach(async () => {
  await backend.reviseCancel();
  await backend.reviseDiscard();
  unmount();
  vi.restoreAllMocks();
});

async function panel(text: string) {
  const host = await mountCatalog();
  await select(host, 'monarch');
  await until('Modell', () => host.querySelector('[data-redraw] [aria-label="Modell"]'));
  await click(buttons(host, 'Variation ableiten')[0]);
  const el = host.querySelector<HTMLTextAreaElement>('[data-redraw] textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return host;
}

describe('Katalog: ganze Spec (B-1313)', () => {
  it('AC-03/AC-04: neue Figur mit dem Claude CLI', async () => {
    const start = vi.spyOn(backend, 'reviseStart');
    const host = await panel('Ein Bauer mit Hut');
    await pickValue(host, 'Art der Variation', 'new');
    await pickValue(host, 'Modell', '@claude');
    await click(buttons(host, 'Variationen erzeugen')[0]);
    expect(start.mock.calls.at(-1)!.slice(5)).toEqual(['new', 2, 'claude']);
    await until('Modal', () => document.body.querySelector('[data-verarbeitung]')?.textContent?.includes('Claude CLI rechnet'));
    await until('Vorschläge', () => host.querySelectorAll('[data-variation]').length === 2, 8000);
  });

  it('AC-02/AC-04: komplett umbauen ersetzt das Asset ohne ID-Feld', async () => {
    const create = vi.spyOn(backend, 'reviseCreate');
    const host = await panel('Ganz in Blau');
    await pickValue(host, 'Art der Variation', 'rewrite');
    await click(buttons(host, 'Variationen erzeugen')[0]);
    await until('Vorschlag', () => host.querySelector('[data-variation]'), 8000);
    expect(host.querySelector('[aria-label^="ID für"]')).toBeNull();
    await click(buttons(host, 'monarch ersetzen')[0]);
    expect(create).toHaveBeenCalledWith(expect.any(Number), 0, '');
  });
});
