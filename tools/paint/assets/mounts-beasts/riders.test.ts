// Die neun Reittiere im Spiel (B-1422): jedes mit allen Bewegungen, Bildzahlen und Zeiten des Königs auf dem Pferd und allein im Gatter; stehende Füße laufen genau mit dem Boden.
import { describe, expect, it } from 'vitest';
import type { Stueck } from '../../core';
import { stuecke as king } from '../king';
import type { P2 } from '../king/chain';
import { wegPunkte } from '../king/legs';
import { FAKTOR } from '../king/measures';
import { haltung } from '../king/pose';
import { stuecke as wald } from '../mounts-forest';
import { elefant, WEG } from '../mounts-forest/elephantPose';
import { stuecke as edel } from '../mounts-noble';
import { hund } from './caninePose';
import { stuecke as nacht } from './index';

const ALLE = [...edel, ...wald, ...nacht], [pferd] = king;
const NAMEN = ['schimmel', 'einhorn', 'pegasus', 'hirsch', 'elefant', 'wolf', 'weisser-wolf', 'hoellenhund', 'albtraum'];
const GAENGE = ['schritt', 'trab', 'galopp'] as const, BEINE = ['vn', 'vf', 'hn', 'hf'] as const;
const hole = (id: string): Stueck => ALLE.find((s) => s.id === id)!;
const lauf = (g: (typeof GAENGE)[number], p: number) => {
  const h = haltung(g, p), k = hund(h);
  // Die nahen Hufe des Pferds sagen, wann ein Lauf steht: Hunde laufen in seinem Takt
  return { k, unten: { vn: h.vn.huf[1], hn: h.hn.huf[1], vf: h.vf?.huf[1] ?? 0, hf: h.hf?.huf[1] ?? 0 } };
};

/** Prüft jeden stehenden Fuß: Er muss je Umlauf `weg` (Maleinheiten) zurücklaufen. Liefert, wie viele standen. */
function rutscht(name: string, weg: number, fuss: (p: number, b: (typeof BEINE)[number]) => { p: P2; steht: boolean }): number {
  let fest = 0;
  for (let i = 0; i < 40; i++) for (const b of BEINE) {
    const a = fuss(i / 40, b), z = fuss((i + 0.4) / 40, b);
    if (!a.steht || !z.steht) continue;
    fest++;
    expect(Math.abs(a.p[0] - z.p[0] - 0.01 * weg), `${name} ${b} ${i}`).toBeLessThan(1);
  }
  return fest;
}

describe('neun Reittiere', () => {
  it.each(NAMEN)('%s hat jede Bewegung des Pferds mit derselben Bildzahl und Zeit und steht allein im Gatter', (name) => {
    const wie = (s: Stueck) => Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, [b.frames, name === 'elefant' && b.weg ? 0 : b.fps]])), s = hole(`figuren/monarch-${name}`);
    const soll = Object.fromEntries(Object.entries(pferd.bewegungen).map(([n, b]) => [n, [b.frames, name === 'elefant' && b.weg ? 0 : b.fps]]));
    expect(wie(s)).toEqual(soll);
    for (const [n, b] of Object.entries(pferd.bewegungen)) expect(!!s.bewegungen[n].weg, n).toBe(!!b.weg);
    expect(hole(`reittiere/${name}`).bewegungen.schritt.frames).toBe(14);
  });

  it('stehende Pfoten der Hunde laufen in jedem Gang mit dem Boden', { timeout: 60_000 }, () => {
    for (const g of GAENGE) {
      const tief = Math.max(...Array.from({ length: 40 }, (_v, i) => lauf(g, i / 40).unten.vn));
      const n = rutscht(`Hund ${g}`, wegPunkte(g) / FAKTOR, (p, b) => {
        const { k, unten } = lauf(g, p);
        return { p: k[b].ballen, steht: unten[b] > tief - 0.5 };
      });
      expect(n, g).toBeGreaterThan(10);
    }
  });

  it('stehende Füße des Elefanten laufen in jedem Gang mit dem Boden', { timeout: 60_000 }, () => {
    for (const g of GAENGE) {
      const n = rutscht(`Elefant ${g}`, WEG[g] / FAKTOR, (p, b) => {
        const e = elefant(g, p)[b];
        return { p: e.fuss, steht: e.heb === 0 };
      });
      expect(n, g).toBeGreaterThan(10);
    }
  });
});
