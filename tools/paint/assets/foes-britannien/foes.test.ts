// Gegner von Britannien: gleiche Bewegungen, Bildzahlen und Takte wie die Gegner, die sie ersetzen; das Bild des Treffers reißt am Rand nicht ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../core';
import { packe } from '../../core/pack';
import { stuecke as wald } from '../foes';
import { stuecke as hoehle } from '../foes-cave';
import { lauf as eberlauf } from './boarMoves';
import { stuecke } from './index';
import { lauf as ritterlauf } from './knightMoves';
import { lauf as sachsenlauf } from './saxonMoves';
import { lauf as diebeslauf } from './thiefMoves';

/** Ersatz → Vorbild, wie in data/worlds, und das Bild des Treffers. */
const ERSETZT: Record<string, [string, number]> = {
  'gegner/wegelagerer': ['gegner/gier', 5], 'gegner/sachsenkrieger': ['gegner/goblin', 5], 'gegner/wildeber': ['gegner/wolf', 5], 'gegner/schwarzer-hund': ['gegner/alphawolf', 5],
  'gegner/huegelgrabkrieger': ['gegner/skelett', 6], 'gegner/schlachtenrabe': ['gegner/fledermaus', 7], 'gegner/gruener-ritter': ['gegner/hoehlentroll', 7],
};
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

describe('Gegner von Britannien', () => {
  it('jeder Ersatz ist gemalt', () => expect(stuecke.map((s) => s.id).sort()).toEqual(Object.keys(ERSETZT).sort()));

  it.each(Object.entries(ERSETZT))('%s bewegt sich im Takt von %s', (neu, [alt]) => {
    const a = hole(neu, stuecke), b = hole(alt, [...wald, ...hoehle]);
    expect(takt(a)).toEqual(takt(b));
    expect(a.masstab ?? 45.3).toBe(b.masstab ?? 45.3);
    expect(Object.keys(a.bewegungen.angriff.punkte!(0, 16))).toEqual(Object.keys(b.bewegungen.angriff.punkte!(0, 16)));
  });

  it.each(stuecke.map((s) => [s.id, s] as const))('%s: kein Bild reißt am Rand ab', { timeout: 120_000 }, (id, s) => {
    for (const [n, b] of Object.entries(s.bewegungen)) for (const i of n === 'angriff' ? [2, 4, ERSETZT[id][1], ERSETZT[id][1] + 1] : [0, Math.floor(b.frames / 3), Math.floor((2 * b.frames) / 3)]) {
      const e = b.male(i, b.frames), { frameW, frameH } = packe([e], s.masstab ?? 45.3);
      expect(amRand(e.farbe), `${n} ${i}`).toBeLessThan(0.03);
      if (n !== 'death' && e.glut) expect(amRand(e.glut), `Glut ${n} ${i}`).toBeLessThan(0.03);
      expect(speicher(b.frames, frameW, frameH), n).toBeLessThan(16);
    }
  });

  it.each(Object.entries(ERSETZT))('%s trifft vorn: Die Waffe reicht beim Treffer weiter als im Stand', (id, [, treffer]) => {
    const b = hole(id, stuecke).bewegungen, spitze = (n: string, i: number) => b[n].punkte!(i, b[n].frames).spitze;
    expect(spitze('angriff', treffer)[0]).toBeGreaterThan(spitze('idle', 0)[0] + 0.2);
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!stuecke.every((s) => existsSync(manifest(s.id))))('jeder Gegner bleibt unter 26 MiB', () => {
    for (const s of stuecke) {
      const m = JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>;
      expect(Object.values(m).reduce((q, a) => q + speicher(a.frames, a.frameW, a.frameH), 0), s.id).toBeLessThan(26);
    }
  });

  it.each([['Dieb', diebeslauf, 'an'], ['Sachse', sachsenlauf, 'an'], ['Ritter', ritterlauf, 'an'], ['Eber', eberlauf, 'hn']] as const)('%s: der stehende Fuß läuft genau mit dem Boden', (_n, lauf, fuss) => {
    const weg = 1000, x = (u: number) => (lauf(u, weg) as Record<string, number>)[`${fuss}x`], y = (u: number) => (lauf(u, weg) as Record<string, number>)[`${fuss}y`];
    // Mitten im Stand: dort liegt die Sohle flach, der Fuß ist am tiefsten und bleibt es
    const tief = Math.max(...Array.from({ length: 100 }, (_v, i) => y(i / 100))), flach = Array.from({ length: 100 }, (_v, i) => i / 100).filter((u) => Math.abs(y(u) - tief) < 0.01 && Math.abs(y(u + 0.01) - tief) < 0.01);
    expect(flach.length).toBeGreaterThan(8);
    const gleit = flach.map((u) => x(u) - x(u + 0.01)).sort((a, b) => a - b);
    expect(gleit[Math.floor(gleit.length / 2)]).toBeCloseTo(0.01 * weg, 1);
  });
});
