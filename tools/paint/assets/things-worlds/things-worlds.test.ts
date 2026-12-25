// Wächter der Bauten, Lichter und Zeichen der eigenen Welten: Jedes Gegenstück kennt dieselben Bewegungen, Bildzahlen und Merkpunkte wie der
// gemalte Standardbau, den es ersetzt, und die Kacheln des Wetters laufen ohne Naht um.
import { describe, expect, it } from 'vitest';
import type { Bild, Ebenen, Stueck } from '../../core';
import { stuecke as haeuser } from '../houses';
import { stuecke as feste } from '../stronghold';
import { stuecke as dinge } from '../things';
import { TON } from './flood';
import { stuecke } from './index';
import { NEIGUNG } from './weather';

const alle = [...haeuser, ...feste, ...dinge], finde = (liste: Stueck[], id: string): Stueck => {
  const s = liste.find((q) => q.id === id);
  if (!s) throw new Error(`❌ ${id} fehlt`);
  return s;
};
const LICHTER = ['fackel', 'laterne', 'schale'].flatMap((art) => ['sengoku', 'nil', 'britannien'].map((welt): [string, string] => [`objekte/licht-${art}-${welt}`, `objekte/licht-${art}-standard`]));
/** Gegenstück und gemaltes Vorbild. */
const PAARE: [string, string][] = [['gebaeude-paper/pagode', 'gebaeude-paper/turm'], ['gebaeude-paper/rundhaus', 'gebaeude-paper/farm'], ['objekte/steinkreis', 'objekte/portal'], ['objekte/steinkreis-wirbel', 'objekte/portal-wirbel'], ...LICHTER];

/** Größter Sprung der Deckkraft zwischen Spalte (oder Zeile) `a` und `b`. */
function sprung(m: Bild, a: number, b: number, quer: boolean): number {
  let max = 0;
  for (let i = 0; i < (quer ? m.w : m.h); i++) {
    const p = quer ? a * m.w + i : i * m.w + a, q = quer ? b * m.w + i : i * m.w + b;
    max = Math.max(max, Math.abs(m.d[p * 4 + 3] - m.d[q * 4 + 3]));
  }
  return max;
}

/** Deckende Punkte der Auflage über der Gehlinie, unter denen kein Bau steht. */
function daneben(auflage: Ebenen, bau: Ebenen): number {
  let n = 0;
  const { farbe: a } = auflage, { farbe: b } = bau;
  for (let y = 0; y < Math.floor(auflage.fy) - 2; y++) for (let x = 0; x < a.w; x++) {
    const X = Math.round(x - auflage.fx + bau.fx), Y = Math.round(y - auflage.fy + bau.fy);
    if (a.d[(y * a.w + x) * 4 + 3] > 0.3 && !(b.d[(Y * b.w + X) * 4 + 3] > 0.5)) n++;
  }
  return n;
}

describe('Bauten und Lichter der eigenen Welten', () => {
  it.each(PAARE)('%s kennt die Bewegungen von %s', (neu, alt) => {
    const a = finde(stuecke, neu).bewegungen, b = finde(alle, alt).bewegungen, bilder = (q: Stueck['bewegungen']) => Object.fromEntries(Object.entries(q).map(([n, w]) => [n, w.frames]));
    expect(bilder(a)).toEqual(bilder(b));
  });

  it.each(PAARE.filter(([n]) => !n.endsWith('wirbel')))('%s setzt die Merkpunkte von %s', (neu, alt) => {
    const a = finde(stuecke, neu).bewegungen, b = finde(alle, alt).bewegungen, fehlt: string[] = [];
    for (const [n, w] of Object.entries(b)) for (const p of Object.keys(w.punkte?.(0, w.frames) ?? {})) if (!(p in (a[n].punkte?.(0, a[n].frames) ?? {}))) fehlt.push(`${n}:${p}`);
    expect(fehlt).toEqual([]);
  }, 60_000);
});

describe('Schaden an der Pagode', () => {
  it('liegt in jeder Ausbaustufe ganz auf dem Bau', () => {
    const bau = finde(stuecke, 'gebaeude-paper/pagode').bewegungen, risse = finde(stuecke, 'objekte/riss-pagode-3').bewegungen, stufen = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'];
    expect(stufen.map((n) => daneben(risse[n === 'stand' ? n : 'idle'].male(0, 1), bau[n].male(0, 1)))).toEqual([0, 0, 0, 0, 0]);
  }, 120_000);
});

/** Mittlere Helligkeit (ohne Deckung) der Zeilen `von` bis `bis`. */
function licht(m: Bild, von: number, bis: number): number {
  let f = 0, a = 0;
  for (let y = von; y < bis; y++) for (let x = 0; x < m.w; x++) { const i = (y * m.w + x) * 4; f += m.d[i] + m.d[i + 1] + m.d[i + 2]; a += 3 * m.d[i + 3]; }
  return f / a;
}

/** Mittlere Deckung der Zeilen `von` bis `bis` ab der Bezugslinie. */
function deckung(m: Ebenen, von: number, bis: number): number {
  const { farbe: f, fy } = m;
  let s = 0;
  for (let y = fy + von; y < fy + bis; y++) for (let x = 0; x < f.w; x++) s += f.d[(y * f.w + x) * 4 + 3];
  return s / ((bis - von) * f.w);
}

describe('Zeichen und Wetter', () => {
  it('lässt den Regen im Taifun deutlich schräg fallen', () => {
    expect(NEIGUNG).toBeGreaterThanOrEqual(0.34);
  });

  it('deckt mit dem Flutwasser am Rand kaum, gleich darunter satt und läuft unten in den Fluss aus', () => {
    const m = finde(stuecke, 'effekte/flut-welle').bewegungen.vorn.male(0, 1);
    // An der Uferlinie scheint die Wiese durch; davor übernimmt der Fluss selbst, dort darf keine Kante stehen
    expect(deckung(m, 0, 5)).toBeGreaterThan(0.3);
    expect(deckung(m, 0, 5)).toBeLessThan(0.75);
    expect(deckung(m, 16, 44)).toBeGreaterThan(0.9);
    expect(deckung(m, m.farbe.h - m.fy - 3, m.farbe.h - m.fy)).toBeLessThan(0.2);
  });

  it('malt die Flut farblos, damit das Spiel sie wie den Fluss der Stunde färben kann', () => {
    for (const id of ['effekte/flut-welle', 'effekte/flut-gischt']) for (const [n, b] of Object.entries(finde(stuecke, id).bewegungen)) {
      const { d } = b.male(0, b.frames).farbe;
      let bunt = 0;
      for (let i = 0; i < d.length; i += 4) bunt = Math.max(bunt, Math.abs(d[i] - d[i + 1]), Math.abs(d[i + 1] - d[i + 2]));
      expect(bunt, `${id} ${n}`).toBeLessThan(0.001);
    }
  });

  it('trifft mit der Fläche den Ton, durch den das Spiel seine Farbe teilt', () => {
    const m = finde(stuecke, 'effekte/flut-welle').bewegungen.vorn.male(0, 1);
    expect(Math.abs(licht(m.farbe, m.fy + 10, m.fy + 60) - TON)).toBeLessThan(0.04);
  });

  it('vergibt jede Kennung nur einmal', () => {
    expect(new Set(stuecke.map((s) => s.id)).size).toBe(stuecke.length);
  });

  it('malt die vier Kämpfer an Deck unter den Kennungen der Truppen', () => {
    expect(Object.keys(finde(stuecke, 'objekte/fracht-truppe').bewegungen).sort()).toEqual(['archer', 'eliteArcher', 'eliteWarrior', 'warrior']);
  });

  it('legt das Wetter als Ring an, und die Kacheln haben in x keine Naht', () => {
    for (const id of ['effekte/regen-striche', 'effekte/wind-striche', 'effekte/sand-striche', 'effekte/sand-schwaden', 'effekte/flut-welle']) {
      const s = finde(stuecke, id);
      expect(s.ring, id).toBe(true);
      for (const [n, b] of Object.entries(s.bewegungen)) {
        const m = b.male(0, 1).farbe;
        let innen = 0;
        for (let x = 1; x < m.w; x++) innen = Math.max(innen, sprung(m, x - 1, x, false));
        expect(sprung(m, m.w - 1, 0, false), `${id} ${n}`).toBeLessThanOrEqual(innen);
      }
    }
  }, 60_000);

  it('kachelt Regen, Wind und Sand auch in y', () => {
    for (const id of ['effekte/regen-striche', 'effekte/wind-striche', 'effekte/sand-striche', 'effekte/sand-schwaden']) for (const [n, b] of Object.entries(finde(stuecke, id).bewegungen)) {
      const m = b.male(0, 1).farbe;
      let innen = 0;
      for (let y = 1; y < m.h; y++) innen = Math.max(innen, sprung(m, y - 1, y, true));
      expect(sprung(m, m.h - 1, 0, true), `${id} ${n}`).toBeLessThanOrEqual(innen);
    }
  }, 60_000);
});
