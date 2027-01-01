// Aufbau der Seiten (B-1573): gleiche Abschnitte und Plätze überall, Lücken mit Grund, jedes Stück genau einmal.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readData } from './gamedata';
import { listing, type PageView, type TileView } from './listing';
import { lookup } from './lookup';
import { worldOfPicture, worldOfPiece } from './origins';
import { allPages } from './pages';
import type { Codes, Piece } from './parts';
import { shelve, show } from './show';
import { placer, type PageKind } from './slots';
import { pathsIn, type Paths } from './store';
import { box, type Box } from './testbox';
import { fillData, put } from './testworld';

const ROOT = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const codes = JSON.parse(readFileSync(path.join(ROOT, 'tools/preview/codes.json'), 'utf8')) as Codes;
const WORLDS = ['standard', 'nil', 'britannien', 'sengoku'];
let b: Box;

beforeEach(() => {
  b = box();
});
afterEach(() => b.remove());

/** Echte Spieldaten und echte Codes, aber eigener Speicher: Nichts schreibt in das Repo oder nach .preview. */
function real(): Paths {
  mkdirSync(path.dirname(b.paths.codes), { recursive: true });
  for (const name of ['codes.json', 'places.json']) copyFileSync(path.join(ROOT, 'tools/preview', name), path.join(path.dirname(b.paths.codes), name));
  const versions = Object.fromEntries(codes.pieces.map((piece) => [piece.code, [{ nr: 1, file: piece.part === 'klang' ? '1.mp3' : '1.png', hash: 'x', time: 1 }]]));
  put(b, '.preview/state.json', { versions });
  return { ...b.paths, root: ROOT };
}

const kinds = (pages: PageView[], kind: PageKind): PageView[] => pages.filter((page) => page.kind === kind);
const tiles = (pages: PageView[]): (TileView & { at: string })[] =>
  pages.flatMap((page) => page.sections.flatMap((section) => section.tiles.map((tile) => ({ ...tile, at: `${page.key}/${section.id}/${tile.id}` }))));
const tile = (pages: PageView[], at: string) => tiles(pages).find((own) => own.at === at);

describe('AC-01: überall derselbe Aufbau', () => {
  const shape = (page: PageView) => page.sections.map((section) => [section.id, section.title, section.shape, section.view, section.tiles.map((own) => own.id)]);

  it('alle Welten haben dieselben Abschnitte und außer den besonderen Bauten dieselben Plätze in derselben Folge', () => {
    const worlds = kinds(listing(real()).pages, 'world');
    expect(worlds.map((page) => page.key)).toEqual(WORLDS);
    expect(worlds[0].sections.map((section) => section.title)).toEqual(['Überblick', 'Landschaft', 'Gebäude', 'Gegner', 'Reittiere', 'Musik und Klang']);
    for (const page of worlds) expect(shape(page), page.title).toEqual(shape(worlds[0]));
  });

  it('alle Tiefen haben dieselben Abschnitte und dieselben Plätze in derselben Folge', () => {
    const pages = listing(real()).pages;
    const depths = kinds(pages, 'depth');
    expect(depths.map((page) => page.title)).toEqual(['Höhle', 'Mine', 'Eisenstollen', 'Kristallhöhle']);
    const enemies = (page: PageView) => page.sections.find((section) => section.id === 'gegner')?.tiles.length;
    for (const page of depths) {
      expect(page.sections.map((section) => section.title)).toEqual(kinds(pages, 'world')[0].sections.map((section) => section.title));
      // jede Tiefe hat eigene Gegner, aber gleich viele
      expect(shape(page).filter(([id]) => id !== 'gegner'), page.title).toEqual(shape(depths[0]).filter(([id]) => id !== 'gegner'));
      expect(enemies(page), page.title).toBe(enemies(depths[0]));
    }
  });

  it('eine neue Welt und ein neues Gebäude erscheinen von selbst als leere Plätze', () => {
    fillData(b);
    put(b, 'data/worlds/polar.json', { id: 'polar', name: 'Polar', islands: [] });
    put(b, 'data/buildings.json', { ...readData(b.paths, 'buildings'), mill: { name: 'Mühle', hp: 10 } });
    const worlds = kinds(listing(b.paths).pages, 'world');
    expect(worlds.map((page) => page.title)).toEqual(['Königswald', 'Nil', 'Polar']);
    for (const page of worlds) expect(tile(worlds, `${page.key}/gebaeude/mill`)).toMatchObject({ title: 'Mühle', state: 'missing', reason: 'fehlt noch' });
    expect(shape(worlds[2])).toEqual(shape(worlds[0]));
  });
});

describe('AC-02: Lücken nennen ihren Grund', () => {
  it('jede Kachel ohne eigenes Bild hat Namen und Grund, jede mit Bild einen Code', () => {
    const all = tiles(listing(real()).pages);
    expect(all.filter((own) => !own.title || (own.state !== 'own' && !own.reason)).map((own) => own.at)).toEqual([]);
    expect(all.filter((own) => ['own', 'shared'].includes(own.state) && !own.code).map((own) => own.at)).toEqual([]);
  });

  it('ein leerer Platz fehlt noch, zeigt das gemeinsame Bild oder füllt sich mit dem eigenen', async () => {
    fillData(b);
    const seen = () => tile(listing(b.paths).pages, 'nil/gebaeude/workshop');
    expect(seen()).toMatchObject({ title: 'Werkstatt', state: 'missing', reason: 'fehlt noch' });
    await show(b.paths, { part: 'bauten', name: 'werkstatt', file: b.image('a.png') });
    expect(seen()).toMatchObject({ state: 'shared', reason: 'wie Königswald', from: 'koenigswald/gebaeude/workshop', code: 'B1' });
    await show(b.paths, { part: 'bauten', name: 'nil-werkstatt', file: b.image('b.png', 'b') });
    expect(seen()).toMatchObject({ state: 'own', code: 'B2' });
  });

  it('ein gemaltes Ding ohne Stück bekommt einen festen Code, der auch später zu seinem Platz führt', async () => {
    fillData(b);
    const seen = () => tile(listing(b.paths).pages, 'standard/landschaft/portal');
    const code = seen()?.code ?? '';
    expect(code).toMatch(/^W\d+$/);
    expect(seen()?.code).toBe(code);
    expect(lookup(b.paths, code)).toMatchObject({ title: 'Königswald, Landschaft: Portal', file: 'public/grafik/gemalt/objekte/portal/' });
    await show(b.paths, { part: 'landschaft', name: 'portal', file: b.image('a.png') });
    expect(seen()).toMatchObject({ code: 'L1', place: code });
  });
});

describe('Bilder fremder Welten', () => {
  const images = (own: TileView, pieces: Map<string, Piece>) => [
    ...(own.art ?? []).flat().map((image) => worldOfPicture(image, WORLDS)), ...own.pieces.map((view) => worldOfPiece(pieces.get(view.code) as Piece, view.versions.at(-1)?.nr ?? 1, WORLDS)),
  ];

  it('kein Platz zählt nur ein Bild einer fremden Welt als eigenes', () => {
    const pieces = new Map(codes.pieces.map((piece) => [piece.code, piece]));
    const worlds = kinds(listing(real()).pages, 'world');
    const wrong = worlds.flatMap((page) => tiles([page]).filter((own) => own.state === 'own' && images(own, pieces).every((world) => world && world !== page.key)));
    expect(wrong.map((own) => own.at)).toEqual([]);
  });

  it('der japanische Schrein fehlt in Ägypten noch, das Dojo gehört nach Sengoku', () => {
    fillData(b);
    const paint = (leaf: string) => {
      put(b, `public/grafik/gemalt/gebaeude-paper/${leaf}/manifest.json`, { animationen: { stand: { datei: 'a.png', rahmen: [0, 0, 32, 32], frames: 1, spalten: 1 } } });
      b.image(`public/grafik/gemalt/gebaeude-paper/${leaf}/a.png`);
    };
    for (const leaf of ['schrein', 'dojo']) paint(leaf);
    put(b, 'data/hermits.json', { hermits: [{ id: 'priestess', building: 'shrine' }, { id: 'swordsmith', building: 'dojo' }] });
    put(b, 'data/worlds/nil.json', { ...readData(b.paths, 'worlds/nil'), features: { hermit: 'priestess' } });
    put(b, 'data/worlds/sengoku.json', { id: 'sengoku', name: 'Sengoku', islands: [], features: { hermit: 'swordsmith' } });
    const { pages } = listing(b.paths);
    expect(tile(pages, 'nil/gebaeude/einsiedler')).toMatchObject({ title: 'Schrein', state: 'missing', reason: 'fehlt noch, zeigt Sengoku' });
    expect(tile(pages, 'sengoku/gebaeude/einsiedler')).toMatchObject({ title: 'Dojo', state: 'own' });
  });

  it('eine neuere Fassung zählt wieder als eigenes Bild', () => {
    const night = codes.pieces.find((piece) => piece.name === 'spiel-nil-nacht') as Piece;
    expect([1, 2].map((version) => worldOfPiece(night, version, WORLDS))).toEqual(['standard', 'nil']);
  });
});

describe('AC-03: jedes Stück genau einmal', () => {
  it('alle eingecheckten Stücke stehen auf genau einem Platz, Abgelegtes in der Werkbank', () => {
    const all = tiles(listing(real()).pages).flatMap((own) => own.pieces.map((piece) => piece.code));
    expect([...all].sort()).toEqual(codes.pieces.map((piece) => piece.code).sort());
  });

  it('jede alte Adresse führt auf einen Abschnitt, in dem eines ihrer Stücke steht', () => {
    const { pages, moved } = listing(real());
    const groups = new Set(codes.pieces.filter((piece) => !piece.shelved).map((piece) => piece.group ?? 'Einzelstücke'));
    for (const group of groups) {
      const [page, section] = (moved[group] ?? '').split('/');
      const found = pages.find((own) => own.id === page)?.sections.find((own) => own.id === section);
      const inside = found?.tiles.flatMap((own) => own.pieces.map((view) => codes.pieces.find((piece) => piece.code === view.code)?.group ?? 'Einzelstücke'));
      // „Höhle im Spiel“ stand mit im Reiter „Höhle“
      expect(inside?.some((own) => own === group || own === `${group} im Spiel`), group).toBe(true);
    }
  });

  it('Ausnahmen in slots.json nennen echte Stücke und echte Plätze', () => {
    const table = JSON.parse(readFileSync(path.join(ROOT, 'tools/preview/slots.json'), 'utf8')) as { stuecke: Record<string, string>; zeigt: { stuecke: Record<string, unknown> } };
    const names = new Set(codes.pieces.map((piece) => piece.name));
    expect([...Object.keys(table.stuecke), ...Object.keys(table.zeigt.stuecke)].filter((name) => !names.has(name))).toEqual([]);
    const pages = allPages(pathsIn(ROOT));
    const wrong = Object.values(table.stuecke).filter((at) => {
      const [page, section, slot] = at.split('/');
      const own = pages.find((p) => p.key === page)?.sections.find((s) => s.id === section);
      return !own || (slot !== undefined && !own.slots.some((s) => s.id === slot));
    });
    expect(wrong).toEqual([]);
  });

  it('neue Bilder fallen über ihren Namen von selbst auf ihren Platz, Unbekanntes in die Werkbank', () => {
    const at = placer(allPages(pathsIn(ROOT)));
    const spot = (piece: Partial<Piece>) => Object.values(at({ code: 'S1', title: '', part: 'szenen', ...piece } as Piece)).join('/');
    expect(spot({ name: 'nil-tag' })).toBe('nil/ueberblick/tag');
    expect(spot({ name: 'tag', world: 'sengoku' })).toBe('sengoku/ueberblick/tag');
    expect(spot({ name: 'sengoku-dojo', part: 'bauten' })).toBe('sengoku/gebaeude/einsiedler');
    expect(spot({ name: 'koenig-weisser-wolf', part: 'koenig' })).toBe('sengoku/reittiere/eigen-2');
    expect(spot({ name: 'film-begleiter', part: 'koenig' })).toBe('volk/koenig/begleiter');
    expect(spot({ name: 'voellig-neu' })).toBe('werkbank/ohne-platz/voellig-neu');
  });

  it('Abgelegtes wechselt in die Werkbank und zurück', async () => {
    fillData(b);
    const spots = () => tiles(listing(b.paths).pages).filter((own) => own.pieces.length > 0).map((own) => own.at);
    await show(b.paths, { part: 'gegner', name: 'troll', file: b.image('a.png') });
    expect(spots()).toEqual(['standard/gegner/miniboss']);
    shelve(b.paths, ['F1'], true);
    expect(spots()).toEqual(['werkbank/abgelegt/F1']);
  });

  it('ein Stück kann zu einer Welt gehören, „alle“ hebt das auf', async () => {
    fillData(b);
    const file = b.image('a.png');
    const seen = () => tiles(listing(b.paths).pages).filter((own) => own.pieces.length > 0).map((own) => own.at);
    await show(b.paths, { part: 'bauten', name: 'werkstatt', world: 'nil', file });
    expect(seen()).toEqual(['nil/gebaeude/workshop']);
    await show(b.paths, { part: 'bauten', name: 'werkstatt', world: 'alle', file });
    expect(seen()).toEqual(['standard/gebaeude/workshop']);
    await expect(show(b.paths, { part: 'gegner', name: 'mumie', world: '../x', file })).rejects.toThrow('ungültig');
  });
});
