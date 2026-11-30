// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend } from '../../api';
import { mountCatalog, select } from '../catalog/catalogTesting';
import { buttons, click, unmount, until } from '../testing';
import { pickValue, selectedValue } from '@webkit/testing/select';

// B-1298/AC-01 (Satzvorlagen), AC-06 (Zustände) und AC-10 (Vorbild); das Backend prüfen die Rust-Tests von `revise`.

afterEach(async () => {
  await backend.reviseCancel();
  await backend.reviseDiscard();
  unmount();
  vi.restoreAllMocks();
});

async function panel() {
  const host = await mountCatalog();
  await select(host, 'monarch');
  await until('Panel', () => host.querySelector('[data-redraw] textarea'));
  await until('Modell', () => host.querySelector('[data-redraw] [aria-label="Modell"]'));
  return host;
}

const feld = (host: HTMLElement) => host.querySelector<HTMLTextAreaElement>('[data-redraw] textarea')!;

async function schreibe(host: HTMLElement, text: string) {
  const el = feld(host);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const knopf = (host: HTMLElement, text: string) => buttons(host, text)[0] as HTMLButtonElement | undefined;

describe('Katalog: Neu zeichnen (B-1298)', () => {
  it('AC-06: Bereit, Läuft, Vorschlag, Übernehmen', async () => {
    const apply = vi.spyOn(backend, 'reviseApply');
    const host = await panel();
    expect(knopf(host, 'Vorschlag erzeugen')!.disabled).toBe(true);
    await schreibe(host, 'Der Rock blau.');
    await click(knopf(host, 'Vorschlag erzeugen')!);
    await until('Läuft', () => knopf(host, 'Abbrechen'));
    await until('Vorschlag', () => host.querySelector('[data-aenderungen]'), 8000);
    expect(host.querySelector('[data-vergleich]')!.textContent).toContain('Jetzt');
    expect(host.querySelector('[data-aenderungen]')!.textContent).toContain('koenigsrot → koenigsblau');
    expect(apply).not.toHaveBeenCalled();
    await click(knopf(host, 'Übernehmen')!);
    expect(apply).toHaveBeenCalledWith(expect.any(Number));
    await until('wieder bereit', () => !host.querySelector('[data-aenderungen]'));
    expect(feld(host).value).toBe('Der Rock blau.');
  }, 15000);

  it('AC-06: während Übernehmen sind Übernehmen, Verwerfen und Neu erzeugen gesperrt', async () => {
    let fertig = () => {};
    const apply = vi.spyOn(backend, 'reviseApply').mockReturnValue(new Promise<void>((r) => (fertig = r)));
    const host = await panel();
    await schreibe(host, 'Der Rock blau.');
    await click(knopf(host, 'Vorschlag erzeugen')!);
    await until('Vorschlag', () => host.querySelector('[data-aenderungen]'), 8000);
    await click(knopf(host, 'Übernehmen')!);
    for (const name of ['Übernehmen', 'Verwerfen', 'Neu erzeugen']) expect(knopf(host, name)!.disabled).toBe(true);
    await click(knopf(host, 'Übernehmen')!);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Wird gespeichert und vollständig gerendert');
    await act(async () => fertig());
  }, 15000);

  it('AC-06: Abgelehnt mit Feld und Regel, noch einmal mit Hinweis', async () => {
    const start = vi.spyOn(backend, 'reviseStart');
    const host = await panel();
    await schreibe(host, 'Fehler bitte');
    await click(knopf(host, 'Vorschlag erzeugen')!);
    await until('Abgelehnt', () => host.querySelector('[data-abgelehnt]'), 8000);
    expect(host.querySelector('[data-abgelehnt]')!.textContent).toContain('teile.kopf · ausserhalb-auswahl');
    expect(knopf(host, 'Übernehmen')).toBeUndefined();
    await click(knopf(host, 'Noch einmal mit diesem Hinweis')!);
    expect(start.mock.calls.at(-1)![4]).toContain('ausserhalb-auswahl');
  }, 15000);

  it('AC-06: ohne Modell Anleitung, Prompt gesperrt, Rendern bleibt', async () => {
    const status = await backend.modelsStatus();
    vi.spyOn(backend, 'modelsStatus').mockResolvedValue({ ...status, runtime: false });
    const host = await mountCatalog();
    await select(host, 'monarch');
    await until('Anleitung', () => host.querySelector('[data-kein-modell]'));
    expect(feld(host).disabled).toBe(true);
    expect(knopf(host, 'Nur neu rendern')!.disabled).toBe(false);
  });

});

describe('Katalog: Prompt mit Vorbild (B-1298)', () => {
  it('AC-10: ein gewähltes Vorbild geht in den Auftrag', async () => {
    const start = vi.spyOn(backend, 'reviseStart');
    const host = await panel();
    await schreibe(host, 'Gleiche Farben');
    await pickValue(host, 'Vorbild', 'pferd');
    expect(feld(host).value).toBe('Gleiche Farben @pferd ');
    await click(knopf(host, 'Vorschlag erzeugen')!);
    expect(start.mock.calls.at(-1)![3]).toEqual(['pferd']);
  });

  it('AC-01 und AC-10: Satzvorlage füllt, @id wird gemeldet und entfernbar', async () => {
    const start = vi.spyOn(backend, 'reviseStart');
    const host = await panel();
    await click(knopf(host, 'Material')!);
    expect(feld(host).value).toContain('Das Material');
    await schreibe(host, 'Wie @pf');
    await click(knopf(host, '@pferd')!);
    expect(feld(host).value).toBe('Wie @pferd ');
    await until('Vorbild', () => host.querySelector('[data-vorbild="pferd"]'));
    await click(knopf(host, 'Vorschlag erzeugen')!);
    expect(start.mock.calls.at(-1)![3]).toEqual(['pferd']);
    await schreibe(host, 'Wie @niemand');
    await until('unbekannt', () => host.textContent?.includes('@niemand gibt es nicht'));
    await click(host.querySelector('[aria-label="Vorbild niemand entfernen"]')!);
    expect(feld(host).value).toBe('Wie ');
  });
});

describe('Katalog: Variation ableiten (B-1299)', () => {
  const waehle = (host: HTMLElement) => click(knopf(host, 'Variation ableiten')!);

  it('AC-01: zwei Vorschläge, erst anlegen schreibt den gewählten unter seiner ID', async () => {
    const create = vi.spyOn(backend, 'reviseCreate');
    const start = vi.spyOn(backend, 'reviseStart');
    const host = await panel();
    await waehle(host);
    await schreibe(host, 'Zwei Farben');
    await click(knopf(host, 'Variationen erzeugen')!);
    expect(start.mock.calls.at(-1)!.slice(5, 7)).toEqual(['copy', 2]);
    await until('Vorschläge', () => host.querySelectorAll('[data-variation]').length === 2, 8000);
    expect(create).not.toHaveBeenCalled();
    expect(knopf(host, 'Übernehmen')).toBeUndefined();
    let weiter = () => {};
    create.mockImplementationOnce(async (lauf, index, id) => {
      await new Promise<void>((r) => (weiter = r));
      create.mockRestore();
      await backend.reviseCreate(lauf, index, id);
    });
    await click(knopf(host, 'monarch-2 anlegen')!);
    expect(host.textContent).toContain('Wird gespeichert und vollständig gerendert');
    expect(create).toHaveBeenCalledWith(expect.any(Number), 1, 'monarch-2');
    await act(async () => weiter());
    await until('angelegt', () => host.querySelector('[data-variation="1"]')!.textContent!.includes('angelegt ✓'));
    expect(host.querySelector('[data-variation="0"]')!.textContent).not.toContain('angelegt ✓');
    await click(knopf(host, 'Alle verwerfen')!);
    await until('leer', () => !host.querySelector('[data-variationen]'));
  }, 15000);

  it('AC-03: Ausbaustufe ist bei einer Figur nicht wählbar, abgelehnte ID wird gezeigt', async () => {
    const host = await panel();
    await waehle(host);
    await pickValue(host, 'Art der Variation', 'stage');
    expect(selectedValue(host, 'Art der Variation')).toBe('copy');
    await pickValue(host, 'Art der Variation', 'variant');
    await pickValue(host, 'Anzahl Vorschläge', '1');
    await schreibe(host, 'Eine Farbe');
    await click(knopf(host, 'Variationen erzeugen')!);
    await until('Vorschlag', () => host.querySelector('[data-variation="0"] input'), 8000);
    const feldId = host.querySelector<HTMLInputElement>('[data-variation="0"] input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(feldId, 'monarch');
      feldId.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click(knopf(host, 'monarch anlegen')!);
    await until('Grund', () => host.textContent!.includes('monarch gibt es schon'));
  }, 15000);
});

