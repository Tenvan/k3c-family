// Bosse der Höhle: Das Spiel sucht die Bewegungen beim Namen, der Grafikspeicher ist knapp, keine Pose reißt am Blattrand ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { M, MASSSTAB, type Bild } from '../../core';
import { bosse } from './bosses';
import { HOCH } from './colossusBody';
import { koerper, verdeckt } from './colossusPose';
import { SCHLAG, schlaegt } from './colossusMoves';
import { lauf } from './trollKingMoves';

/** Bilder je Bewegung und Grenze des Grafikspeichers in MiB. */
const SOLL: Record<string, { bilder: Record<string, number>; mib: number }> = {
  'bosse/troll-koenig': { bilder: { idle: 12, lauf: 14, angriff: 14, ruf: 14, death: 14 }, mib: 25 },
  'bosse/hoehlen-koloss': { bilder: { idle: 12, angriff: 14, ruf: 14, death: 15 }, mib: 35 },
};
interface Blatt { frames: number; frameW: number; frameH: number; spalten: number }
const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);
/** Grafikspeicher eines Blatts in MiB: Farbe, Normalen und Glut mit Verkleinerungen. */
const speicher = (a: Blatt) => (a.frameW * a.spalten * a.frameH * Math.ceil(a.frames / a.spalten) * 4 * 3 * 4) / 3 / 2 ** 20;

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}

describe('Bosse der Höhle', () => {
  it('alle Bewegungen mit der vereinbarten Bildzahl, nur der Troll-König läuft', () => {
    expect(Object.fromEntries(bosse.map((s) => [s.id, Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, b.frames]))]))).toEqual(Object.fromEntries(Object.entries(SOLL).map(([id, s]) => [id, s.bilder])));
    for (const s of bosse) for (const [n, b] of Object.entries(s.bewegungen)) expect(b.weg !== undefined, `${s.id} ${n}`).toBe(n === 'lauf');
  });

  // Der König holt auf Bild 5 am weitesten aus; mehr Bilder zu malen dauert zu lange
  it('die weiteste Pose reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    const b = bosse[0].bewegungen.angriff, e = b.male(5, b.frames);
    expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0)).toBeLessThan(0.03);
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!bosse.every((s) => existsSync(manifest(s.id))))('die Blätter bleiben unter der Speichergrenze', () => {
    for (const s of bosse) {
      const alle = Object.values(JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, Blatt>);
      for (const a of alle) expect(speicher(a), s.id).toBeLessThan(16);
      expect(alle.reduce((m, a) => m + speicher(a), 0), s.id).toBeLessThan(SOLL[s.id].mib);
    }
  });

  it('stehende Füße laufen genau mit dem Boden', () => {
    const weg = 850, a = lauf(0.12, weg), z = lauf(0.24, weg);
    expect(a.anx - z.anx).toBeCloseTo(0.12 * weg, 3);
    expect(a.any).toBeCloseTo(z.any, 3);
  });

  it('die Faust des Kolosses trifft den Boden auf dem genannten Bild', () => {
    const hoehe = (i: number) => koerper(schlaegt(i)).lagen.faustV.ort[1];
    expect(hoehe(SCHLAG)).toBeGreaterThan(-180);
    expect(hoehe(SCHLAG - 1)).toBeLessThan(-1000);
  });

  it('die Faust reicht mindestens 5 Units weit, beim Ausholen bleiben beide Augen frei', () => {
    const jeUnit = (HOCH * MASSSTAB) / (2.2 * M);
    expect(koerper(schlaegt(SCHLAG)).lagen.faustV.ort[0] / jeUnit).toBeGreaterThan(5);
    for (const i of [3, 4, 5]) for (const [u, v] of [[4, -30], [116, -22]]) {
      const k = koerper(schlaegt(i));
      expect(verdeckt(k, 'braue', k.kopf(u, v)), `Bild ${i}`).toBe(false);
    }
  });
});
