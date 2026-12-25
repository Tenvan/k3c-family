// Aufteilung der Seite: Jedes Stück steht auf genau einer Seite in genau einem Reiter (B-1410).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listing } from './listing';
import { PAGES, placeOf } from './pages';
import { PARTS } from './parts';
import { shelve, show } from './show';
import type { Codes } from './parts';
import { box, type Box } from './testbox';

const codes = JSON.parse(readFileSync(fileURLToPath(new URL('./codes.json', import.meta.url)), 'utf8')) as Codes;

describe('Menüpunkte', () => {
  it('jeder Teil hat genau eine Seite, jede Gruppe steht nur einmal', () => {
    for (const part of PARTS) expect(PAGES.filter((page) => page.parts.includes(part.id)), part.id).toHaveLength(1);
    const groups = PAGES.flatMap((page) => page.groups);
    expect(groups.filter((group, i) => groups.indexOf(group) !== i)).toEqual([]);
  });

  it('jedes eingecheckte Stück hat eine Seite, die Titelbilder gibt es', () => {
    const ids = new Set(PAGES.map((page) => page.id));
    expect(codes.pieces.filter((piece) => !ids.has(placeOf(piece.part, piece.group).page)).map((piece) => piece.code)).toEqual([]);
    const known = new Set(codes.pieces.map((piece) => piece.code));
    expect(PAGES.filter((page) => !known.has(page.cover)).map((page) => page.id)).toEqual([]);
  });

  it('eine unbekannte Gruppe bekommt einen eigenen Reiter auf der Seite ihres Teils', () => {
    expect(placeOf('gegner', 'Drachen')).toEqual({ page: 'gegner', group: 'Drachen' });
  });
});

describe('Reittiere', () => {
  const pageOf = (code: string) => {
    const piece = codes.pieces.find((p) => p.code === code);
    return piece && placeOf(piece.part, piece.group).page;
  };

  it('stehen direkt unter König und Volk und beginnen mit dem Stall', () => {
    const at = PAGES.findIndex((page) => page.id === 'volk');
    expect(PAGES[at + 1]).toMatchObject({ id: 'reittiere', title: 'Reittiere', plan: { title: 'Stall' }, worlds: true });
  });

  it('haben ein eigenes Tier als Titelbild, nicht den Gegner auf dem Kamel', () => {
    const page = PAGES.find((p) => p.id === 'reittiere');
    expect(codes.pieces.find((piece) => piece.code === page?.cover)?.name).toMatch(/^entwurf-reittier-(?!.*-gang$)/);
  });

  it('nehmen ihre Stücke mit, der König zu Pferd und die Bilder der Gegner bleiben', () => {
    expect(['F460', 'F461', 'F462', 'F6', 'F554', 'F556'].map(pageOf)).toEqual(['reittiere', 'reittiere', 'reittiere', 'volk', 'gegner', 'gegner']);
    for (const part of ['koenig', 'gegner', 'volk', 'spiel'] as const) expect(placeOf(part, 'Reittiere: Entwürfe')).toEqual({ page: 'reittiere', group: 'Reittiere: Entwürfe' });
  });
});

describe('Liste', () => {
  let b: Box;
  beforeEach(() => {
    b = box();
  });
  afterEach(() => b.remove());

  it('zeigt jedes Stück genau einmal und leere Reiter gar nicht', async () => {
    await show(b.paths, { part: 'gegner', name: 'wolf', group: 'Wolf', file: b.image('a.png') });
    await show(b.paths, { part: 'gegner', name: 'troll', group: 'Höhle', file: b.image('b.png', 'b') });
    await show(b.paths, { part: 'klang', name: 'horn', file: b.image('c.png', 'c') });
    const spots = () => listing(b.paths).pages.flatMap((page) => page.groups.flatMap((g) => g.pieces.map((p) => `${page.id}/${g.title}/${p.code}`)));
    expect(spots()).toEqual(['gegner/Wolf/F1', 'gegner/Höhle/F2', 'klang/Einzelstücke/K3']);
    shelve(b.paths, ['F1'], true);
    expect(spots()).toEqual(['gegner/Höhle/F2', 'klang/Einzelstücke/K3', 'werkbank/Abgelegt/F1']);
    expect(listing(b.paths).pages.every((page) => page.plan ?? page.groups.length > 0)).toBe(true);
  });

  it('ein Stück kann zu einer Welt gehören, „alle“ hebt das auf', async () => {
    const file = b.image('a.png');
    const seen = () => listing(b.paths).pages.flatMap((page) => page.groups.flatMap((g) => g.pieces.map((p) => p.world)));
    await show(b.paths, { part: 'gegner', name: 'mumie', world: 'nil', file });
    expect(seen()).toEqual(['nil']);
    await show(b.paths, { part: 'gegner', name: 'mumie', world: 'alle', file });
    expect(seen()).toEqual([undefined]);
    await expect(show(b.paths, { part: 'gegner', name: 'mumie', world: '../x', file })).rejects.toThrow('ungültig');
  });
});
