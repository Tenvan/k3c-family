// Ganz vorn liegen Stücke frei im Bild: Endet ein Zweig oder Halm am Blattrand, steht im Spiel eine senkrechte Schnittkante.
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../core';
import { stuecke as britannien } from '../landscape-britannien';
import { stuecke as nil } from '../landscape-nil';
import { stuecke as sengoku } from '../landscape-sengoku';
import { vordergrund } from './foreground';

/** Größte Deckkraft an einem Rand; geprüft wird das gemalte Bild, denn das fertige Blatt bekommt beim Beschneiden immer einen leeren Rand. */
function rand(b: Bild, seite: 'links' | 'rechts' | 'unten'): number {
  const n = seite === 'unten' ? b.w : b.h;
  const punkt = (i: number) => (seite === 'unten' ? (b.h - 1) * b.w + i : i * b.w + (seite === 'links' ? 0 : b.w - 1));
  return Array.from({ length: n }, (_v, i) => b.d[punkt(i) * 4 + 3]).reduce((a, v) => Math.max(a, v), 0);
}

const alle: Stueck[] = [...vordergrund, ...sengoku, ...nil, ...britannien];
const vorn = (name: string) => alle.filter((s) => s.id.includes(`/${name}-`));

describe('Vordergrund', () => {
  it.each(vorn('vorn-ast'))('$id endet links, rechts und unten nicht am Blattrand', async (s) => {
    const { farbe } = await s.bewegungen.ruhe.male(0, 1);
    expect((['links', 'rechts', 'unten'] as const).map((r) => rand(farbe, r))).toEqual([0, 0, 0]);
  });

  it.each(vorn('vorn-schilf'))('$id endet links und rechts nicht am Blattrand', async (s) => {
    const { farbe } = await s.bewegungen.ruhe.male(0, 1);
    expect((['links', 'rechts'] as const).map((r) => rand(farbe, r))).toEqual([0, 0]);
  });
});
