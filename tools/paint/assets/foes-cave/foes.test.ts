// Gegner der Höhle: Bewegungen vollständig, Grafikspeicher unter der Grenze, kein Bild reißt am Blattrand ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild } from '../../core';
import { packe } from '../../core/pack';
import { AUFPRALL, beisst, BISS, BISSBILDER, schwebt, stirbt } from './batMoves';
import { gegner } from './foes';
import { lauf as skelettlauf } from './skeletonMoves';
import { lauf as trolllauf } from './trollMoves';

const SOLL: Record<string, Record<string, number>> = {
  'gegner/skelett': { idle: 12, lauf: 16, angriff: 14, death: 14 },
  'gegner/fledermaus': { idle: 12, lauf: 14, angriff: 14, death: 14 },
  'gegner/hoehlentroll': { idle: 12, lauf: 16, angriff: 14, death: 14 },
};
/** Das weiteste Bild des Angriffs: Hieb, Biss und Keulenschlag. Mehr zu malen dauert zu lange. */
const WEIT: Record<string, number> = { 'gegner/skelett': 6, 'gegner/fledermaus': 7, 'gegner/hoehlentroll': 7 };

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

describe('Gegner der Höhle', () => {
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
    for (const lauf of [skelettlauf, trolllauf]) {
      const weg = 480, a = lauf(0.12, weg), z = lauf(0.24, weg);
      expect(a.anx - z.anx).toBeCloseTo(0.12 * weg, 3);
      expect(a.any).toBeCloseTo(z.any, 3);
    }
  });

  it('die Stützfaust des Trolls steht vor dem fernen Fuß und rutscht nicht', () => {
    const weg = 431, h = [0.3, 0.4, 0.5, 0.6, 0.7].map((u) => trolllauf(u, weg));
    for (let i = 1; i < h.length; i++) expect(h[i - 1].vx - h[i].vx).toBeCloseTo(0.1 * weg, 3);
    for (const q of h.slice(2)) expect(q.vx - q.afx).toBeGreaterThan(180);
  });

  it('die Fledermaus beißt mit weitem Maul zu, schwebt danach weiter und fällt im Tod auf den Boden', () => {
    expect(beisst(BISS - 1).maul).toBeGreaterThan(1.5);
    expect(beisst(BISS).maul).toBeLessThan(0.2);
    for (const [k, v] of Object.entries(schwebt(0))) expect(beisst(BISSBILDER)[k as keyof ReturnType<typeof beisst>], k).toBeCloseTo(v, 1);
    // Der Fall wird schneller, danach bleibt der Leib liegen
    const y = (i: number) => stirbt(i).y;
    expect(y(AUFPRALL) - y(AUFPRALL - 1)).toBeGreaterThan(y(AUFPRALL - 2) - y(AUFPRALL - 3));
    expect(Math.abs(y(16) - y(AUFPRALL + 3))).toBeLessThan(6);
  });
});
