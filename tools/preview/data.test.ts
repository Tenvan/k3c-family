// Reihenfolge der Seite: Das Intro steht ganz oben und nur einmal.

import { describe, expect, it } from 'vitest';

interface Piece {
  code: string;
  group?: string;
}
interface Part {
  id: string;
  pieces: Piece[];
}
const { introFirst } = (await import(new URL('./page/data.js', import.meta.url).href)) as { introFirst: (parts: Part[]) => Part[] };

const piece = (code: string, group?: string): Piece => ({ code, group });
const part = (id: string, ...pieces: Piece[]): Part => ({ id, pieces });
const order = (parts: Part[]) => parts.map((p) => [p.id, p.pieces.map((x) => x.code).join(' ')]);

describe('Intro zuerst', () => {
  it('steht als eigener Teil oben und fehlt an seiner alten Stelle', () => {
    const parts = introFirst([part('spiel', piece('S89'), piece('S208', 'Startfilm'), piece('S238', 'Startfilm')), part('gegner', piece('F1'))]);
    expect(order(parts)).toEqual([['intro', 'S208'], ['spiel', 'S89 S238'], ['gegner', 'F1']]);
    expect(parts[0].pieces[0].group).toBeUndefined();
  });

  it('leere Teile fallen weg, ohne Intro bleibt alles gleich', () => {
    expect(order(introFirst([part('spiel', piece('S208'))]))).toEqual([['intro', 'S208']]);
    const parts = [part('spiel', piece('S89'))];
    expect(introFirst(parts)).toBe(parts);
  });
});
