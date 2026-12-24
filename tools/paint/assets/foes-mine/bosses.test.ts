// Bosse der Mine: Das Spiel sucht die Bewegungen beim Namen, der Grafikspeicher ist knapp, keine Pose reißt am Blattrand ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { M, MASSSTAB, type Bild } from '../../core';
import { bosse } from './bosses';
import { HOCH, TRIFFT } from './pitLord';
import { AUGEN } from './pitLordBody';
import { SCHLAG, schlaegt, steht, stirbt } from './pitLordMoves';
import { koerper, verdeckt } from './pitLordPose';
import { AUFSCHLAG, stirbt as faellt } from './ratQueenMoves';
import { lauf, SCHLAG as BISS, schlaegt as springt } from './ratQueenMoves';

/** Bilder je Bewegung und Grenze des Grafikspeichers in MiB. */
const SOLL: Record<string, { bilder: Record<string, number>; mib: number }> = {
  'bosse/ratten-koenigin': { bilder: { idle: 12, lauf: 14, angriff: 14, ruf: 14, death: 14 }, mib: 25 },
  'bosse/gruben-fuerst': { bilder: { idle: 12, angriff: 14, ruf: 14, death: 15 }, mib: 35 },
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

describe('Bosse der Mine', () => {
  it('alle Bewegungen mit der vereinbarten Bildzahl, nur die Ratten-Königin läuft', () => {
    expect(Object.fromEntries(bosse.map((s) => [s.id, Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, b.frames]))]))).toEqual(Object.fromEntries(Object.entries(SOLL).map(([id, s]) => [id, s.bilder])));
    for (const s of bosse) for (const [n, b] of Object.entries(s.bewegungen)) expect(b.weg !== undefined, `${s.id} ${n}`).toBe(n === 'lauf');
  });

  // Am weitesten reichen die Königin auf dem Trefferbild und die gerufenen Ratten im Sprung; mehr Bilder zu malen dauert zu lange
  it('die weitesten Posen reißen am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const [n, i] of [['angriff', BISS], ['ruf', 11]] as const) {
      const b = bosse[0].bewegungen[n], e = b.male(i, b.frames);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0), n).toBeLessThan(0.03);
    }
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

  it('die Klauen der Königin treffen auf dem genannten Bild den Boden', () => {
    expect(springt(BISS).ny).toBeGreaterThan(-120);
    expect(springt(BISS - 1).ny).toBeLessThan(-700);
  });

  it('die Hacke trifft auf dem genannten Bild mindestens 5 Units vor dem Fußpunkt in den Boden', () => {
    const jeUnit = (HOCH * MASSSTAB) / (2.2 * M), spitze = (i: number) => koerper(schlaegt(i)).hacke(372, 142 - schlaegt(i).griff);
    expect(TRIFFT / jeUnit).toBeGreaterThan(5);
    expect(spitze(SCHLAG)[1]).toBeGreaterThan(-60);
    expect(spitze(SCHLAG - 1)[1]).toBeLessThan(-1200);
  });

  it('beim Ausholen bleiben beide Augen frei, im Stand ruht der Stiel am Boden', () => {
    for (const i of [3, 4, 5]) for (const { u, v } of AUGEN) {
      const k = koerper(schlaegt(i));
      expect(verdeckt(k, 'braue', k.kopf(u, v)), `Bild ${i}`).toBe(false);
    }
    for (const u of [0, 0.25, 0.5]) expect(Math.abs(koerper(steht(u)).hacke(0, 700)[1])).toBeLessThan(34);
  });
  it('vom Packen bis zum Treffer liegen beide Hände am Stiel, beim Ausholen über der Krone', () => {
    for (let i = 1.1; i <= SCHLAG; i += 0.35) {
      const h = schlaegt(i), k = koerper(h), [x, y] = k.hacke(-6, h.nab), [fx, fy] = k.lagen.faustN.ort;
      expect(h.zwei, `Bild ${i}`).toBe(1);
      expect(Math.hypot(x - fx, y - fy), `Bild ${i}`).toBeLessThan(120);
    }
    for (const i of [3, 4]) for (const t of ['faustN', 'faustS'] as const) expect(koerper(schlaegt(i)).lagen[t].ort[1], `${t} Bild ${i}`).toBeLessThan(koerper(schlaegt(i)).krone(0, 0)[1]);
  });

  it('die Kronen fallen, ohne zu schweben: jedes Bild tiefer als das davor, bis sie liegen', () => {
    const hoch = (i: number) => koerper(stirbt(i)).krone(0, 0)[1], wege = [7, 8, 9].map((i) => hoch(i + 1) - hoch(i));
    expect(Math.min(...wege)).toBeGreaterThan(150);
    expect(hoch(10)).toBeGreaterThan(-200);
    expect(Math.abs(hoch(14) - hoch(10))).toBeLessThan(60);
    expect(faellt(AUFSCHLAG - 1).krone, 'die Königin verliert sie erst beim Aufschlag').toBeCloseTo(0, 1);
  });
});
