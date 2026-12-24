// Gegner der Kristallhöhle: Bewegungen vollständig, Grafikspeicher unter der Grenze, kein Schlag reißt am Blattrand ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild } from '../../core';
import { packe } from '../../core/pack';
import { gegner } from './foes';
import { marschiert, SCHLAG, schlaegt as rammt } from './guardMoves';
import { speerspitze } from './guardBody';
import { HIEB, huepft } from './impMoves';
import { fliege } from './shatter';
import { STOSS } from './spiderMoves';

const SOLL: Record<string, Record<string, number>> = {
  'gegner/kristallspinne': { idle: 12, lauf: 16, angriff: 14, death: 14 },
  'gegner/splitterling': { idle: 12, lauf: 14, angriff: 14, death: 14 },
  'gegner/kristallwaechter': { idle: 12, lauf: 16, angriff: 15, death: 14 },
};
/** Das weiteste Bild des Angriffs. Mehr zu malen dauert zu lange. */
const WEIT: Record<string, number> = { 'gegner/kristallspinne': STOSS, 'gegner/splitterling': HIEB, 'gegner/kristallwaechter': SCHLAG };

const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);
/** Grafikspeicher aller drei Gegner. */
const GRENZE_MIB = 60;

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}
/** Grafikspeicher eines Blatts in MiB: Farbe, Normalen und Glut mit Verkleinerungen. */
function speicher(frames: number, frameW: number, frameH: number): number {
  const spalten = Math.min(frames, Math.floor(4096 / frameW));
  return (frameW * spalten * frameH * Math.ceil(frames / spalten) * 4 * 3 * 4) / 3 / 2 ** 20;
}

describe('Gegner der Kristallhöhle', () => {
  it('alle Bewegungen mit der vereinbarten Bildzahl', () => {
    expect(Object.fromEntries(gegner.map((s) => [s.id, Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, b.frames]))]))).toEqual(SOLL);
    for (const s of gegner) expect(s.bewegungen.lauf.weg).toBeGreaterThan(0);
  });

  it('der weiteste Schlag reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const s of gegner) {
      const b = s.bewegungen.angriff, e = b.male(WEIT[s.id], b.frames), { frameW, frameH } = packe([e], s.masstab ?? 45.3);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0), s.id).toBeLessThan(0.03);
      expect(speicher(b.frames, frameW, frameH), s.id).toBeLessThan(16);
    }
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!gegner.every((s) => existsSync(manifest(s.id))))('alle Blätter zusammen bleiben unter der Grenze', () => {
    const alle = gegner.flatMap((s) => Object.values(JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>));
    for (const a of alle) expect(speicher(a.frames, a.frameW, a.frameH)).toBeLessThan(16);
    expect(alle.reduce((m, a) => m + speicher(a.frames, a.frameW, a.frameH), 0)).toBeLessThan(GRENZE_MIB);
  });

  it('stehende Füße laufen genau mit dem Boden', () => {
    const weg = 700;
    for (const [lauf, von, bis] of [[marschiert, 0.12, 0.3], [huepft, 0.08, 0.16]] as const) {
      const a = lauf(von, weg), z = lauf(bis, weg);
      expect(a.anx - z.anx).toBeCloseTo((bis - von) * weg, 3);
      expect(a.any).toBeCloseTo(z.any, 3);
    }
  });

  it('der Speer des Wächters steckt beim Treffer vor ihm im Boden', () => {
    const [x, y] = speerspitze(rammt(SCHLAG));
    expect(x).toBeGreaterThan(800);
    expect(Math.abs(y)).toBeLessThan(80);
  });

  it('Bruchstücke fallen auf den Boden und bleiben liegen', () => {
    const wurf = { weit: 500, hoch: 700, fall: 12000, zug: 0, seed: 3 };
    for (let nr = 0; nr < 12; nr++) {
      const a = fliege(wurf, nr, { ort: [0, -900], w: 40 }, [60, 0], 1.2), z = fliege(wurf, nr, { ort: [0, -900], w: 40 }, [60, 0], 1.6);
      expect(a.ort[1]).toBeGreaterThan(-100);
      expect(z.ort[0]).toBeCloseTo(a.ort[0], 3);
      expect(z.w).toBeCloseTo(a.w, 3);
    }
  });
});
