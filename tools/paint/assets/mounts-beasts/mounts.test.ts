// Entwürfe Reitwolf, Weißer Wolf, Höllenhund und Albtraum: Sie stehen auf dem Boden, und ihre Farben halten sie auseinander.
import { describe, expect, it } from 'vitest';
import { Bild, type RGB } from '../../core';
import { haltung } from '../king/pose';
import { Farbblatt } from '../mounts-worlds/tintSheet';
import { TIERE } from './all';
import { reittier, teilAuf } from './beast';
import { GEISTTON, GLUTTON } from './flame';

type Ausschnitt = [number, number, number, number];
const GANZ: Ausschnitt = [160, 180, 130, 20];
const FUESSE: Ausschnitt = [160, 8, 130, 20];
function gemalt(wer: string, gang: 'stand' | 'trab', phase: number, aus: Ausschnitt): Farbblatt {
  const b = new Farbblatt(aus);
  TIERE[wer](haltung(gang, phase)).male(b);
  return b;
}
const hell = ([r, g, b]: RGB) => 0.3 * r + 0.59 * g + 0.11 * b;
/** Mittlere Helligkeit von Rumpf und nahen Beinen. */
function fellhelle(b: Farbblatt): number {
  let summe = 0, n = 0;
  for (let i = 0; i < b.a.length; i++) {
    const t = teilAuf(b, i);
    if (b.a[i] < 0.9 || (t !== 'rumpf' && t !== 'hinterbein' && t !== 'vorderbein')) continue;
    summe += hell([b.alb[i * 3], b.alb[i * 3 + 1], b.alb[i * 3 + 2]]) / b.a[i];
    n++;
  }
  return summe / n;
}

describe('Tiere der Nacht', () => {
  it.each(Object.keys(TIERE))('%s tritt in keiner Phase in den Boden', { timeout: 30_000 }, (wer) => {
    for (let i = 0; i < 16; i++) {
      const b = gemalt(wer, 'trab', i / 16, FUESSE), zeile = Math.ceil((1005 - b.oy) * b.S) * b.w;
      expect(b.a.subarray(zeile).reduce((m, a) => Math.max(m, a), 0), `Phase ${i}`).toBeLessThan(0.05);
    }
  });

  it('das Fell des weißen Wolfs ist weit heller als jedes andere', { timeout: 30_000 }, () => {
    const weiss = fellhelle(gemalt('weisser-wolf', 'stand', 0, GANZ));
    expect(weiss).toBeGreaterThan(0.6);
    for (const wer of ['wolf', 'hoellenhund', 'albtraum']) expect(weiss, wer).toBeGreaterThan(1.7 * fellhelle(gemalt(wer, 'stand', 0, GANZ)));
  });

  it.each(Object.keys(TIERE))('was am %s leuchtet, reißt keine Löcher ins Fell', { timeout: 30_000 }, (wer) => {
    const farbe = new Bild(260, 200), t = reittier(TIERE[wer])(haltung('stand', 0));
    farbe.d.fill(1);
    t.leuchten?.({ farbe, glut: new Bild(260, 200), imBild: (x, y) => [x * 0.18, y * 0.18], mass: 0.18, teil: () => 'rumpf' }, 0);
    let dicht = 1;
    for (let i = 3; i < farbe.d.length; i += 4) dicht = Math.min(dicht, farbe.d[i]);
    expect(dicht).toBeGreaterThan(0.99);
  });

  it('das Geisterfeuer ist türkisweiß, weder blau wie der Umhang noch warm wie die Glut', () => {
    for (const f of [GEISTTON.kern, GEISTTON.mitte, GEISTTON.saum]) expect(f[1], `${f}`).toBeGreaterThan(0.95 * f[2]);
    expect(hell(GEISTTON.mitte)).toBeGreaterThan(0.75);
    expect(GEISTTON.mitte[2]).toBeGreaterThan(3 * GLUTTON.mitte[2]);
  });
});
