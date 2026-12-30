// @vitest-environment happy-dom
// Verhalten der Seite selbst: Kacheln und Platzhalter, alte Adressen, Tastatur nach der Großansicht, Bauplan.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Tile = Record<string, unknown> & { id: string };
interface Data { state: { pages: object[]; wishes: object[]; moved: Record<string, string> }; spotOf: (code: string) => { page: { id: string }; tile: Tile } | undefined }
interface Page { showSection: (page: object, section: object, open: (spot: object) => void) => HTMLElement[] }
interface Plan { loadBuildings: (world: string) => Promise<boolean>; showPlan: (depth: number, redraw: () => void) => HTMLElement[]; findBuilding: (code: string) => { show: () => void } | undefined }
interface Viewer { open: (spot: object, key?: string) => Promise<void>; close: () => void; view: { onClose: () => void } }
interface Route { homeOf: (target: object) => object; parse: (hash: string) => object }

const load = async <T>(name: string): Promise<T> => (await import(`./web/${name}.js`)) as T;
const HTML = readFileSync(path.resolve('tools/preview/web/index.html'), 'utf8');
const BODY = HTML.slice(HTML.indexOf('<body>') + 6, HTML.indexOf('<script'));

const piece = (code: string) => ({ code, title: `Bild ${code}`, versions: [{ nr: 1, url: `/media/${code}/1.png`, time: 0 }] });
const own = (id: string, code: string): Tile => ({ id, title: id, state: 'own', code, pieces: [piece(code)] });
const section = (id: string, tiles: Tile[]) => ({ id, title: id, shape: 'thing', tiles });
const page = (id: string, key: string, kind: string, tiles: Tile[]) => ({ id, key, title: id, kind, sections: [section('ueberblick', []), section('gebaeude', tiles), section('gegner', [])] });

let data: Data;
let viewer: Viewer;
let pages: ReturnType<typeof page>[];

beforeEach(async () => {
  document.body.innerHTML = BODY;
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} });
  data = await load<Data>('data');
  viewer = await load<Viewer>('viewer');
  viewer.view.onClose = () => {};
  pages = [
    { id: 'start', key: 'start', title: 'Start', kind: 'start', sections: [section('neu', []), section('wuensche', [])] },
    page('koenigswald', 'standard', 'world', [own('burg', 'B1'), own('turm', 'B2')]),
    page('aegypten', 'nil', 'world', [
      { id: 'burg', title: 'Burg', state: 'shared', reason: 'wie koenigswald', from: 'koenigswald/gebaeude/burg', code: 'B1', pieces: [] },
      { id: 'turm', title: 'Turm', state: 'missing', reason: 'fehlt noch', pieces: [] },
      { id: 'tor', title: 'Tor', state: 'absent', reason: 'gibt es hier nicht', pieces: [] },
      { id: 'schrein', title: 'Schrein', state: 'missing', reason: 'fehlt noch, zeigt Sengoku', code: 'W9', pieces: [piece('B7')] },
    ]),
  ];
  Object.assign(data.state, { pages, wishes: [], moved: { 'gegner/Wolf': 'koenigswald/gegner' } });
});

async function draw(at: number): Promise<HTMLElement> {
  const { showSection } = await load<Page>('page');
  const main = document.querySelector('main') as HTMLElement;
  main.replaceChildren(...showSection(pages[at], pages[at].sections[1], (spot) => void viewer.open(spot)));
  return main;
}

describe('Kacheln', () => {
  it('AC-02: ein leerer Platz hat dieselbe Kachel mit Namen und Grund', async () => {
    const tiles = [...(await draw(2)).querySelectorAll('.tile')];
    expect(tiles.map((tile) => [tile.querySelector('strong')?.textContent, tile.querySelector('.reason')?.textContent])).toEqual([
      ['Burg', 'wie koenigswald'], ['Turm', 'fehlt noch'], ['Tor', 'gibt es hier nicht'], ['Schrein', 'fehlt noch, zeigt Sengoku'],
    ]);
    expect(tiles.map((tile) => tile.querySelectorAll('.screen').length)).toEqual([1, 1, 1, 1]);
    // gemeinsame und fremde Bilder stehen blass dahinter, Leeres lässt sich nicht öffnen
    expect(tiles.map((tile) => tile.querySelector('img')?.getAttribute('src') ?? '')).toEqual(['/media/B1/1.png', '', '', '/media/B7/1.png']);
    expect(tiles.map((tile) => tile.querySelector('.face')?.tagName)).toEqual(['BUTTON', 'DIV', 'DIV', 'BUTTON']);
  });

  it('bleiben beim Nachladen stehen, solange sich nichts ändert', async () => {
    const before = [...(await draw(1)).querySelectorAll('.tile')];
    pages[1].sections[1].tiles[1] = own('turm', 'B3');
    const after = [...(await draw(1)).querySelectorAll('.tile')];
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });

  it('ein Code führt zu seinem eigenen Platz, nicht zu dem, der nur sein Bild zeigt', () => {
    expect(['B1', 'W9', 'B7', 'B99'].map((code) => data.spotOf(code)?.page.id)).toEqual(['koenigswald', 'aegypten', 'aegypten', undefined]);
  });
});

describe('Adressen', () => {
  it('AC-03: alte Adressen führen an die neue Stelle, Unbekanntes zum Start', async () => {
    localStorage.setItem('k3c-welt', 'nil');
    const { homeOf, parse } = await load<Route>('route');
    const home = (hash: string) => homeOf(parse(hash));
    expect(home('#/gegner/Wolf')).toEqual({ page: 'koenigswald', section: 'gegner', rest: [] });
    expect(home('#/gegner/Unbekannt')).toEqual({ page: 'aegypten', section: 'gegner', rest: [] });
    expect(home('#/gebaeude/Bauplan')).toEqual({ page: 'aegypten', section: 'gebaeude', rest: ['bauplan'] });
    expect(home('#/welten/Aufbau/standard/island1')).toEqual({ page: 'koenigswald', section: 'ueberblick', rest: ['inseln', 'island1'] });
    expect(home('#/start/Gemerkte%20%C3%84nderungen')).toEqual({ page: 'start', section: 'wuensche', rest: [] });
    expect(home('#/aegypten/gebaeude/burg')).toEqual({ page: 'aegypten', section: 'gebaeude', rest: ['burg'] });
    expect(home('#/gibtsnicht')).toEqual({ page: 'start', section: 'neu', rest: [] });
  });
});

describe('Großansicht', () => {
  const button = (main: HTMLElement) => main.querySelector('[data-code="B2"] button') as HTMLElement;

  it('gibt die Tastatur beim Schließen dem Knopf zurück, von dem sie kam', async () => {
    const face = button(await draw(1));
    face.focus();
    face.click();
    expect(document.activeElement?.id).toBe('viewer');
    expect(document.querySelector('#bar .code')?.textContent).toBe('B2');
    viewer.close();
    expect(document.activeElement).toBe(face);
  });

  it('nimmt nach einem Neuzeichnen die Kachel desselben Platzes', async () => {
    const face = button(await draw(1));
    face.focus();
    face.click();
    pages[1].sections[1].tiles[1] = { ...own('turm', 'B2'), hint: 'neu' };
    const again = button(await draw(1));
    viewer.close();
    expect(face.isConnected).toBe(false);
    expect(document.activeElement).toBe(again);
  });

  it('öffnet bei einem gemeinsamen Bild den Platz, dem es gehört', async () => {
    ((await draw(2)).querySelector('button.face') as HTMLElement).click();
    expect(document.querySelector('#where')?.textContent).toBe('koenigswald, gebaeude');
    viewer.close();
  });
});

describe('Bauplan', () => {
  it('B-1385: dunkelt einen Platz nur auf den Ebenen ab, auf denen er noch nicht freigeschaltet ist', async () => {
    const stairs = { code: 'G9', building: 'stairsDown', title: 'Treppe runter', offset: 8, hubLevels: [1, 2], depths: [0, 1], file: 'data/hub.json' };
    const town = { buildings: [{ id: 'stairsDown', code: 'G8', title: 'Treppe runter', kind: 'same', homes: [], looks: [], steps: [], facts: [], differs: [] }], sites: [stairs],
      levels: [1, 2].map((nr) => ({ code: `G${nr}`, nr, facts: [] })), depths: ['Wald', 'Höhle'].map((title) => ({ title, layers: [] })), rules: [], width: 100 };
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, json: () => Promise.resolve(town) }));
    vi.stubGlobal('ResizeObserver', class {
      constructor(private readonly seen: (entries: object[]) => void) {}
      observe() { this.seen([{ contentRect: { width: 1000 } }]); }
    });
    const plan = await load<Plan>('buildings');
    await plan.loadBuildings('standard');
    const main = document.querySelector('main') as HTMLElement;
    const sites = (depth: number) => {
      main.replaceChildren(...plan.showPlan(depth, () => {}));
      return [...main.querySelectorAll('.site')].map((site) => [site.textContent, site.classList.contains('later')]);
    };
    expect(sites(0)).toEqual([['Treppe runter', false]]);
    expect(sites(1)).toEqual([['Treppe runter ab 2', true]]);
    plan.findBuilding('G9')?.show();
    expect(document.querySelector('#drawer .facts dd')?.textContent).toBe('Wald 1, Höhle 2');
  });
});
