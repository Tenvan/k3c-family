// Maßstab nach docs/standards/bildaufbau.md § 2 in Monarchenhöhen (M): Größenstufen aus data/sizes.json, Stücke aus den
// gemalten Quellen (tools/paint) und ihre Höhen an den gemalten Blättern.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruppen, lade } from '../tools/paint/registry';

const ROOT = resolve(import.meta.dirname, '..');
const json = <T>(file: string): T => JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as T;

interface Sizes { bezugPx: number; stufen: Record<string, { m: number }>; assets: Record<string, { stufe: string }> }
interface Manifest { masstab: number; animationen: Record<string, { rahmen: [number, number, number, number] }> }

const sizes = json<Sizes>('data/sizes.json');
const VIEW_UNITS = json<{ profiles: { k2c: { viewUnits: number } } }>('data/look.json').profiles.k2c.viewUnits;
const M = sizes.bezugPx;
/** Leerer Rand um jedes gemalte Bild in Bildpunkten (tools/paint/core/pack.ts). */
const PAD = 4;
/** Eine Unit in Spiel-px, zugleich die Einheit der Rahmen im Manifest. */
const UNIT_PX = 32;

const pieces = (await Promise.all(gruppen().map(lade))).flat().map((p) => p.id);
const troops = pieces.filter((id) => id.startsWith('truppen/'));

const manifestOf = (id: string): string => `public/grafik/gemalt/${id}/manifest.json`;
/** Sollhöhe in M; Truppen ohne eigenen Eintrag (Handwerker, Händler) sind so groß wie Bürger. */
const target = (id: string): number => sizes.stufen[sizes.assets[id]?.stufe ?? 'buerger'].m;

/** Sichtbare Höhe über dem Fußpunkt in M je Bild in Ruhe, Ausbaustufen aufsteigend. */
function heights(id: string): number[] {
  const { masstab, animationen } = json<Manifest>(manifestOf(id));
  const resting = Object.keys(animationen).filter((name) => /^(ruhe|idle|stand(\.s\d)?)$/.test(name)).sort();
  return resting.map((name) => (-animationen[name].rahmen[1] - (PAD * UNIT_PX) / masstab) / M);
}
/** Höhe des fertigen Baus: letzte Ausbaustufe. */
const finished = (id: string): number => heights(id).at(-1) ?? 0;

interface Range { min: number; max: number }
const within = (value: number, { min, max }: Range, id: string): void => {
  expect(value, id).toBeGreaterThanOrEqual(min);
  expect(value, id).toBeLessThanOrEqual(max);
};
const around = (value: number, share: number): Range => ({ min: value * (1 - share), max: value * (1 + share) });

// Richtwerte des Standards; Gebäude dürfen 20 % abweichen.
const PERSON: Range = { min: 0.55, max: 0.65 };
const GREED: Range = { min: 0.35, max: 0.45 };
const SHIP: Range = { min: 2.8, max: 3.2 };
const LEAF_TREE: Range = { min: 2.5, max: 3.5 };
const TOLERANCE = 0.2;
const CLASSES: Record<string, Range & { ids: string[] }> = {
  burg: { min: 3.5, max: 4.5, ids: ['burg'] },
  turm: { min: 2, max: 2.5, ids: ['turm', 'pagode'] },
  mauer: { min: 0.8, max: 1.2, ids: ['mauer'] },
  werkstatt: {
    min: 1,
    max: 1.4,
    ids: [
      'schmiede', 'taverne', 'werkstatt', 'kaserne', 'bogner', 'lager', 'ruestkammer', 'heilplatz', 'dojo', 'schrein',
      'einsiedler-huette', 'farm', 'rundhaus', 'rekrutierungslager', 'hafen',
    ],
  },
};
const SCAFFOLDS = ['geruest-1', 'geruest-3', 'geruest-4', 'geruest-6', 'geruest-schiff', 'hub-geruest'];
const building = (id: string): string => `gebaeude-paper/${id}`;
const buildings = Object.values(CLASSES).flatMap((c) => c.ids.map(building));
const tolerated = ({ min, max }: Range): Range => ({ min: min * (1 - TOLERANCE), max: max * (1 + TOLERANCE) });

const leafTrees = pieces.filter((id) => /^landschaft\/laubbaum-\d$/.test(id));
const firs = pieces.filter((id) => /^landschaft\/tanne-\d$/.test(id));
const trunks = pieces.filter((id) => /^landschaft\/stamm-(vorn|mitte|tief)-\d$/.test(id));
const measured = [
  ...troops, 'gegner/gier', 'gebaeude-paper/schiff', ...buildings, ...SCAFFOLDS.map(building), ...leafTrees, ...firs, ...trunks,
];

describe('Größenstufen (data/sizes.json)', () => {
  it('Bürger und Truppen sind 0,55–0,65 M hoch, Gier 0,35–0,45 M', () => {
    for (const id of troops) within(target(id), PERSON, id);
    within(target('gegner/gier'), GREED, 'gegner/gier');
  });

  it.each(Object.entries(CLASSES))('%s: Stufe im Richtwert (±20 %)', (_, { ids, ...range }) => {
    for (const id of ids.map(building)) {
      expect(sizes.assets[id], id).toBeDefined();
      within(target(id), tolerated(range), id);
    }
  });

  it('jedes gemessene Stück steht in den gemalten Quellen', () => {
    expect(measured.filter((id) => !pieces.includes(id))).toEqual([]);
    expect([troops, leafTrees, firs, trunks].map((list) => list.length > 0)).toEqual([true, true, true, true]);
  });
});

// Die Bilder sind nicht eingecheckt: Ohne `task gen:gemalt` gibt es nichts zu messen.
describe.skipIf(!measured.every((id) => existsSync(join(ROOT, manifestOf(id)))))('gemalte Blätter', () => {
  it('Bürger und Truppen weichen höchstens 15 % von ihrer Stufe ab (Helm und Bogen zählen mit)', () => {
    for (const id of troops) within(finished(id), around(target(id), 0.15), id);
  });

  it('Gier ist 0,35–0,45 M hoch', () => within(finished('gegner/gier'), GREED, 'gegner/gier'));

  it('Schiff ist mit Segel 2,8–3,2 M hoch', () => {
    for (const height of heights('gebaeude-paper/schiff').slice(2)) within(height, SHIP, 'gebaeude-paper/schiff');
    expect(heights('gebaeude-paper/schiff')).toHaveLength(4);
  });

  it.each(Object.entries(CLASSES))('%s: voll ausgebaut im Richtwert (±20 %)', (_, { ids, ...range }) => {
    for (const id of ids.map(building)) within(finished(id), tolerated(range), id);
  });

  it('Burg ist schon auf der ersten Stufe höher als jedes andere Gebäude des Hubs', () => {
    const castle = Math.min(...heights(building('burg')));
    for (const id of buildings.filter((b) => b !== building('burg'))) expect(castle, id).toBeGreaterThan(Math.max(...heights(id)));
  });

  it('Gerüste treffen ihre Stufe (±20 %)', () => {
    for (const id of SCAFFOLDS.map(building)) {
      expect(sizes.assets[id], id).toBeDefined();
      within(finished(id), around(target(id), TOLERANCE), id);
    }
  });

  it.each([['Laubbäume', leafTrees], ['Tannen', firs]])('%s: mindestens drei verschiedene Höhen', (_, trees) => {
    expect(new Set(trees.map((id) => Math.round(finished(id) * 10))).size).toBeGreaterThanOrEqual(3);
  });

  it('der höchste Laubbaum misst 2,5–3,5 M, die höchste Tanne überragt ihn', () => {
    const tallest = Math.max(...leafTrees.map(finished));
    within(tallest, LEAF_TREE, 'höchster Laubbaum');
    expect(Math.max(...firs.map(finished))).toBeGreaterThan(tallest);
  });

  it('die Stämme des alten Waldes ragen oben aus dem Bild', () => {
    for (const id of trunks) expect(finished(id) * M, id).toBeGreaterThan(VIEW_UNITS * UNIT_PX);
  });
});
