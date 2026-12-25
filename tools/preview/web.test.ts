// @vitest-environment happy-dom
// Verhalten der Seite selbst: Der Stall bleibt beim Nachladen stehen, die Tastatur findet nach der Großansicht zurück.

import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Data { state: { pages: object[]; wishes: object[] } }
interface Stall { loadMounts: () => Promise<boolean>; showMounts: (open: (code: string) => void) => HTMLElement[] }
interface Plan { loadBuildings: () => Promise<boolean>; showBuildings: (redraw: () => void) => HTMLElement[]; findBuilding: (code: string) => { show: () => void } | undefined }
interface Viewer { open: (code: string) => boolean; close: () => void; view: { onClose: () => void } }

const load = async <T>(name: string): Promise<T> => (await import(`./web/${name}.js`)) as T;
const mount = (id: string, more = {}) => ({ id, title: id, kind: 'free', state: 'Entwurf', homes: [], pictures: [], codes: ['F1', 'F2'], facts: [], ...more });
const piece = (code: string, url = `/media/${code}/1.png`) => ({ code, title: code, versions: [{ nr: 1, url, time: 0 }] });

let mounts: object[];
let stall: Stall;
let viewer: Viewer;
let data: Data;

/** Zeichnet den Stall so, wie main.js es tut. */
async function draw(): Promise<HTMLElement> {
  await stall.loadMounts();
  const main = document.querySelector('main') as HTMLElement;
  main.replaceChildren(...stall.showMounts((code) => void viewer.open(code)));
  return main;
}

beforeEach(async () => {
  document.body.innerHTML = `<main></main><section id="viewer" tabindex="-1"><div id="bar"><b class="code"></b><button id="slow"></button><button id="pause"></button>
    <button id="sound"></button><button id="grid-toggle"></button><button id="older"></button><button id="newer"></button></div>
    <h2 id="title"></h2><p id="place"></p><div id="stage"><div id="sheet"></div></div></section>`;
  mounts = [mount('hirsch'), mount('wolf', { codes: [], state: 'wird noch gemalt' })];
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, json: () => Promise.resolve({ mounts }) }));
  data = await load<Data>('data');
  data.state.pages = [{ id: 'reittiere', groups: [{ title: 'Reittiere: Entwürfe', pieces: [piece('F1'), piece('F2')] }] }];
  stall = await load<Stall>('mounts');
  viewer = await load<Viewer>('viewer');
  viewer.view.onClose = () => {};
});

describe('Stall', () => {
  it('behält beim Nachladen jede Reihe, deren Inhalt gleich blieb', async () => {
    const before = [...(await draw()).querySelectorAll('article')];
    mounts = [mount('hirsch'), mount('wolf')];
    const after = [...(await draw()).querySelectorAll('article')];
    expect(before).toHaveLength(2);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });

  it('zeigt eine neue Fassung sofort', async () => {
    const [before] = (await draw()).querySelectorAll('article');
    data.state.pages = [{ id: 'reittiere', groups: [{ title: 'Reittiere: Entwürfe', pieces: [piece('F1', '/media/F1/2.png'), piece('F2')] }] }];
    const [after] = (await draw()).querySelectorAll('article');
    expect(after).not.toBe(before);
    expect(after.querySelector('img')?.getAttribute('src')).toBe('/media/F1/2.png');
  });
});

describe('Großansicht', () => {
  it('gibt die Tastatur beim Schließen dem Knopf zurück, von dem sie kam', async () => {
    const button = (await draw()).querySelector('button.code[data-code="F2"]') as HTMLElement;
    button.focus();
    button.click();
    expect(document.activeElement?.id).toBe('viewer');
    viewer.close();
    expect(document.activeElement).toBe(button);
  });

  it('nimmt nach einem Neuzeichnen den Knopf desselben Stücks', async () => {
    const button = (await draw()).querySelector('button.code[data-code="F2"]') as HTMLElement;
    button.focus();
    button.click();
    mounts = [mount('hirsch', { state: 'im Spiel' })];
    await draw();
    viewer.close();
    expect(button.isConnected).toBe(false);
    expect((document.activeElement as HTMLElement).dataset.code).toBe('F2');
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
    await plan.loadBuildings();
    const main = document.querySelector('main') as HTMLElement;
    const redraw = () => main.replaceChildren(...plan.showBuildings(redraw));
    const sites = () => [...main.querySelectorAll('.site')].map((site) => [site.textContent, site.classList.contains('later')]);
    redraw();
    expect(sites()).toEqual([['Treppe runter', false]]);
    [...main.querySelectorAll('button')].find((button) => button.textContent === 'Höhle')?.click();
    expect(sites()).toEqual([['Treppe runter ab 2', true]]);

    main.insertAdjacentHTML('afterend', '<aside id="drawer"></aside>');
    plan.findBuilding('G9')?.show();
    expect(document.querySelector('#drawer .facts dd')?.textContent).toBe('Wald 1, Höhle 2');
  });
});
