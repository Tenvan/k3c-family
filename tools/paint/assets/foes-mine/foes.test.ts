// Gegner der Mine: Bewegungen vollständig, Grafikspeicher unter der Grenze, kein Bild reißt am Blattrand ab, Füße rutschen nicht, Treffer sitzen vorn.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild } from '../../core';
import { packe } from '../../core/pack';
import { gerippe as mensch } from '../foes/skeleton';
import { gegner } from './foes';
import { HIEB as LATERNE, schlaegt as geisthieb, schwebt } from './ghostMoves';
import { gerippe as geist } from './ghostPose';
import { beisst, BISS, lauf as rattenlauf } from './ratMoves';
import { MASS, spitze } from './zombieBody';
import { HIEB, lauf as zombielauf, schlaegt } from './zombieMoves';

const SOLL: Record<string, Record<string, number>> = {
  'gegner/zombie': { idle: 12, lauf: 16, angriff: 16, death: 14 },
  'gegner/rattenschwarm': { idle: 12, lauf: 14, angriff: 15, death: 14 },
  'gegner/grubengeist': { idle: 12, lauf: 14, angriff: 16, death: 14 },
};
/** Das weiteste Bild des Angriffs. Mehr zu malen dauert zu lange. */
const TREFFER: Record<string, number> = { 'gegner/zombie': HIEB, 'gegner/rattenschwarm': BISS, 'gegner/grubengeist': LATERNE };
/** Grafikspeicher aller drei Gegner und eines einzelnen Blatts. */
const GRENZE_MIB = 60;
const BLATT_MIB = 16;

const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);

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

describe('Gegner der Mine', () => {
  it('alle Bewegungen mit der vereinbarten Bildzahl', () => {
    expect(Object.fromEntries(gegner.map((s) => [s.id, Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, b.frames]))]))).toEqual(SOLL);
    for (const s of gegner) expect(s.bewegungen.lauf.weg).toBeGreaterThan(0);
  });

  it('der Schlag reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const s of gegner) {
      const b = s.bewegungen.angriff, e = b.male(TREFFER[s.id], b.frames), { frameW, frameH } = packe([e], s.masstab ?? 45.3);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0), s.id).toBeLessThan(0.03);
      expect(speicher(b.frames, frameW, frameH), s.id).toBeLessThan(BLATT_MIB);
    }
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!gegner.every((s) => existsSync(manifest(s.id))))('alle Blätter zusammen bleiben unter der Grenze', () => {
    const alle = gegner.flatMap((s) => Object.values(JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>));
    for (const a of alle) expect(speicher(a.frames, a.frameW, a.frameH)).toBeLessThan(BLATT_MIB);
    expect(alle.reduce((m, a) => m + speicher(a.frames, a.frameW, a.frameH), 0)).toBeLessThan(GRENZE_MIB);
  });

  it('stehende Füße und Pfoten laufen genau mit dem Boden', () => {
    const weg = 600, a = zombielauf(0.12, weg), z = zombielauf(0.24, weg);
    expect(a.anx - z.anx).toBeCloseTo(0.12 * weg, 3);
    expect(a.any).toBeCloseTo(z.any, 3);
    // Ratte: der ferne Hinterlauf setzt bei 0 auf
    const p = rattenlauf(0.02, weg), q = rattenlauf(0.1, weg);
    expect(p.hfx - q.hfx).toBeCloseTo(0.08 * weg, 3);
    expect([p.hfy, q.hfy].map(Math.abs)).toEqual([0, 0]);
  });

  it('die Hacke steckt beim Treffer vorn im Boden', () => {
    const [x, y] = spitze(schlaegt(HIEB)), [fuss] = mensch(schlaegt(HIEB), MASS).beinF.knoechel;
    expect(x).toBeGreaterThan(fuss + 200);
    expect(Math.abs(y)).toBeLessThan(25);
  });

  it('die Ratte schlägt mit offenem Maul ein und schnappt im Bild danach zu', () => {
    expect(beisst(BISS - 1).kiefer).toBeGreaterThan(0.9);
    expect(beisst(BISS).kiefer).toBeGreaterThan(0.4);
    expect(beisst(BISS + 1).kiefer).toBeLessThan(0.1);
  });

  it('das Ausholen des Grubengeists steht nie still', () => {
    const hand = (i: number) => geist(geisthieb(i)).armF.hand;
    for (let i = 2; i <= LATERNE; i++) expect(Math.hypot(hand(i)[0] - hand(i - 1)[0], hand(i)[1] - hand(i - 1)[1]), `Bild ${i}`).toBeGreaterThan(40);
    expect(hand(5)[0]).toBeLessThan(hand(4)[0]);
  });

  it('der Grubengeist schlägt die Laterne weit nach vorn und kehrt in die Schwebe zurück', () => {
    const x = (i: number) => geist(geisthieb(i)).laterne(0, 84)[0];
    expect(x(LATERNE) - x(LATERNE - 1)).toBeGreaterThan(300);
    expect(x(LATERNE)).toBeGreaterThan(450);
    expect(Math.abs(geisthieb(16).y - schwebt(0).y)).toBeLessThan(1);
  });
});
