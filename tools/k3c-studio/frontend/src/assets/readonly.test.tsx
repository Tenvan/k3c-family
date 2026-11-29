// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { Tabs } from '@webkit/organisms';
import { backend } from '../api';
import { AssetsArea } from './AssetsArea';
import { click, mount, unmount, until } from './testing';

// WB1/AC-02 (005 › 5, 7): Der Bereich Assets hat kein schreibendes Control. Jede Seite (außer review/, RV1) wird mit
// allen Buttons durchgeklickt; dabei darf nur die Lese-Allowlist aufgerufen werden. Neue Seiten in PAGES eintragen
// (Wert: hat die Seite Buttons?), neue Lesemethoden in READ.

const PAGES: Record<string, boolean> = { katalog: true, styleguide: true, sound: true }; // sound = Sound & Quellen (B-892)

/** Lesen, Ansehen, Kopieren und „In Claude öffnen“ (B-701 D-12); alles andere gilt als schreibend. */
const READ = new Set([
  'mock', 'on', 'info', 'openUrl',
  'assetsList', 'assetsIndex', 'assetsCheck', 'assetsGroesse', 'assetsGroesseBasis', 'assetsFrameOhne', 'assetsHintergruende', 'assetsHintergrund', 'assetsGet', 'assetsStyle', 'assetsPrompts', 'assetsReview', 'assetsFrame', 'assetsPixelDiff', 'assetsStufen',
  'assetsRender', // „Nur neu rendern“ ändert keine Spec (B-1298, Nachtrag zu 005)
  'modelsStatus', 'reviseStatus', // „Neu zeichnen“: lesen; geschrieben wird erst mit „Übernehmen“
  'studioSounds', 'studioSoundData', 'studioSources', 'studioWeltSicht', 'worldList', // Welt-Filter (B-1169)
]);

/** Erlaubte Eingabefelder: nur Filter und Suche (`Suchen` aus ListFilter, B-728). */
const INPUTS = new Set(['Filter', 'Suchen', 'Prompt: Was soll sich ändern?']);

let spies: [string, MockInstance][] = [];

beforeEach(() => {
  const b = backend as unknown as Record<string, unknown>;
  spies = Object.keys(b)
    .filter((k) => typeof b[k] === 'function' && !READ.has(k))
    .map((k) => [k, vi.spyOn(b as Record<string, () => unknown>, k).mockImplementation(() => Promise.reject(new Error(`schreibend: ${k}`)))]);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => undefined) }, configurable: true });
  vi.spyOn(window, 'open').mockImplementation(() => null);
});

afterEach(() => {
  unmount();
  vi.restoreAllMocks();
});

/** Hängt die Seite ein und wartet, bis ihr Inhalt steht (Mock-Fixtures laden lazy, unter Last länger als flush(), B-858). */
async function mountPage(page: string, hasButtons: boolean): Promise<HTMLElement> {
  const host = await mount(<Tabs.Root value={page}><AssetsArea /></Tabs.Root>);
  await until(`${page}: Inhalt geladen`, () =>
    (hasButtons ? host.querySelector('button, [role="button"], [data-asset]') : host.textContent?.trim()) && !host.querySelector('[data-checking]'));
  return host;
}

/** Klickt jeden sichtbaren Button, auch die, die erst nach einem Klick erscheinen (höchstens drei Runden). */
async function clickAll(host: HTMLElement) {
  const seen = new Set<Element>();
  for (let round = 0; round < 3; round++) {
    const fresh = [...host.querySelectorAll('button, [role="button"], [data-asset]')].filter((b) => !seen.has(b));
    if (!fresh.length) return seen.size;
    for (const b of fresh) {
      seen.add(b);
      if (b.isConnected) await click(b);
    }
  }
  return seen.size;
}

describe('Bereich Assets ohne schreibende Controls (WB1/AC-02)', () => {
  for (const [page, hasButtons] of Object.entries(PAGES)) {
    it(`${page}: alle Buttons rufen nur Lesemethoden`, async () => {
      const host = await mountPage(page, hasButtons);
      const clicked = await clickAll(host);
      if (hasButtons) expect(clicked, `${page}: Buttons gefunden`).toBeGreaterThan(0);
      for (const [name, spy] of spies) expect(spy, name).not.toHaveBeenCalled();
    });

    it(`${page}: Eingabefelder nur zum Filtern`, async () => {
      const host = await mountPage(page, hasButtons);
      await clickAll(host);
      const fields = [...host.querySelectorAll('input, textarea, select')].filter(
        (f) => f.getAttribute('aria-hidden') !== 'true' && (f as HTMLInputElement).type !== 'hidden' && (f as HTMLElement).style.display !== 'none',
      );
      for (const f of fields) expect(INPUTS.has(f.getAttribute('aria-label') ?? ''), f.outerHTML.slice(0, 120)).toBe(true);
    });
  }
});
