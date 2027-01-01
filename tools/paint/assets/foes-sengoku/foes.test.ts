// Gegner von Sengoku: gleiche Bewegungen, Bildzahlen und Takte wie ihre Vorbilder; das Bild des Treffers reißt am Rand nicht ab, Füße rutschen nicht, der Hieb der Schattenkrieger sitzt.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../core';
import { packe } from '../../core/pack';
import { stuecke as wald } from '../foes';
import { stuecke as hoehle } from '../foes-cave';
import { stuecke as mine } from '../foes-mine';
import { stuecke } from './index';
import { HIEB, KLINGE, lauf, MASS, springt, STAND } from './shadowMoves';

/** Ersatz → Vorbild, dazu das Bild des Treffers im Angriff. */
const ERSETZT: [string, string, number][] = [
  ['gegner/kappa', 'gegner/gier', 5], ['gegner/ronin', 'gegner/goblin', 5], ['gegner/tengu', 'gegner/goblin-bogenschuetze', 8],
  ['gegner/schattenkrieger', 'gegner/wolf', 5], ['gegner/schattenmeister', 'gegner/alphawolf', 5], ['gegner/knochensamurai', 'gegner/skelett', 6],
  ['gegner/laternengeist', 'gegner/fledermaus', 7], ['gegner/oni', 'gegner/hoehlentroll', 7], ['gegner/yurei', 'gegner/grubengeist', 7],
];
const hole = (id: string, aus: Stueck[]): Stueck => aus.find((s) => s.id === id)!;
const takt = (s: Stueck) => Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, [b.frames, +b.fps.toFixed(3), +(b.weg ?? 0).toFixed(3)]]));
const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}
/** Grafikspeicher in MiB: Farbe, Normalen und Glut mit Verkleinerungen. */
const speicher = (frames: number, w: number, h: number) => {
  const spalten = Math.min(frames, Math.floor(4096 / w));
  return (w * spalten * h * Math.ceil(frames / spalten) * 4 * 3 * 4) / 3 / 2 ** 20;
};

describe('Gegner von Sengoku', () => {
  it('jeder gemalte Gegner hat genau ein Vorbild', () => {
    expect(stuecke.map((s) => s.id)).toEqual(ERSETZT.map(([neu]) => neu));
  });

  it.each(ERSETZT)('%s bewegt sich im Takt von %s', (neu, alt) => {
    const a = hole(neu, stuecke), b = hole(alt, [...wald, ...hoehle, ...mine]);
    expect(takt(a)).toEqual(takt(b));
    expect(a.masstab ?? 45.3).toBe(b.masstab ?? 45.3);
    expect(Object.keys(a.bewegungen.angriff.punkte!(0, 16))).toEqual(Object.keys(b.bewegungen.angriff.punkte!(0, 16)));
  });

  it('das Bild des Treffers reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const [id, , treffer] of ERSETZT) {
      const s = hole(id, stuecke), b = s.bewegungen.angriff, e = b.male(treffer, b.frames), { frameW, frameH } = packe([e], s.masstab ?? 45.3);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0), id).toBeLessThan(0.03);
      expect(speicher(b.frames, frameW, frameH), id).toBeLessThan(16);
    }
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!stuecke.every((s) => existsSync(manifest(s.id))))('jeder Gegner bleibt unter 26 MiB, jede Bewegung unter 16', () => {
    for (const s of stuecke) {
      const m = JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>, je = Object.values(m).map((a) => speicher(a.frames, a.frameW, a.frameH));
      expect(Math.max(...je), s.id).toBeLessThan(16);
      expect(je.reduce((q, a) => q + a, 0), s.id).toBeLessThan(26);
    }
  });

  it('der Standfuß des Schattenkriegers läuft genau mit dem Boden', () => {
    const weg = 1280, a = lauf(0.06, weg), z = lauf(0.12, weg);
    expect(a.any).toBeCloseTo(-MASS.knoechel, 3);
    expect(a.anx - z.anx).toBeCloseTo(0.06 * weg, 3);
  });

  it('der Sprunghieb trifft weit vorn und endet wieder im Stand', () => {
    const x = (i: number) => {
      const h = springt(i);
      return h.nx + Math.sin((h.kwi * Math.PI) / 180) * KLINGE;
    };
    expect(x(HIEB)).toBeGreaterThan(x(HIEB - 1) + 300);
    expect(springt(16).hx).toBeCloseTo(STAND.hx, 3);
    expect(x(16)).toBeCloseTo(x(0), 0);
  });
});
