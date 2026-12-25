// Wächter der Seekarte: Alles, was `data/painted-scenes/sea-chart.json` nennt, wird hier gemalt, jede Insel jeder Welt hat ein Bild, und die
// Kacheln schließen ohne Naht an. Die Rechenregel prüft layout.test.ts.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Bild } from '../../core';
import { INSELN, stuecke } from './index';
import { BREIT, DUNSTHOEHE, KACHELBREITE, LICHTDICHTE, malehimmel, malelicht, malemeer } from './sea';
import { malekueste } from './sky';

const WURZEL = path.join(import.meta.dirname, '../../../..');
const lies = (datei: string) => JSON.parse(readFileSync(path.join(WURZEL, datei), 'utf8'));
interface Format { sky: string; light: string; title: { clip: string }; notice: { clip: string }; footer: { clip: string } }
const karte = lies('data/painted-scenes/sea-chart.json') as {
  formats: Record<string, Format>; islands: Record<string, Record<string, string>>; fallback: Record<string, string[]>; radius: Record<string, number[]>;
  background: { sea: { piece: string; width: number }; coast: { piece: string; width: number }; clouds: { clip: string }[] };
  split: { height: number }; frame: { corners: string[]; wide: string[] }; ship: { directions: string[] }; marks: { fog: { clip: string }[] }; routeLook: Record<string, { clip?: string }>;
};
const namen = (id: string) => Object.keys(stuecke.find((s) => s.id === `seekarte/${id}`)?.bewegungen ?? {});

/** Mittlerer Farbunterschied zweier Spalten. */
function sprung(b: Bild, x0: number, x1: number): number {
  let s = 0;
  for (let y = 0; y < b.h; y++) for (let c = 0; c < 4; c++) s += Math.abs(b.d[(y * b.w + x0) * 4 + c] - b.d[(y * b.w + x1) * 4 + c]);
  return s / b.h;
}
/** Naht zwischen letzter und erster Spalte im Verhältnis zum Mittel benachbarter Spalten. */
function naht(b: Bild): number {
  let s = 0, n = 0;
  for (let x = 40; x + 1 < b.w; x += 40, n++) s += sprung(b, x, x + 1);
  return sprung(b, b.w - 1, 0) / Math.max(1e-6, s / n);
}

describe('Seekarte', () => {
  it('jede Bewegung der Anordnung ist gemalt', () => {
    const f = karte.formats.wide;
    expect(Object.keys(karte.formats)).toEqual(['wide']);
    expect(['himmel', 'abendlicht', 'titelband', 'hinweis', 'fusszeile'].map(namen)).toEqual([[f.sky], [f.light], [f.title.clip], [f.notice.clip], [f.footer.clip]]);
    for (const w of karte.background.clouds) for (const id of ['wolken', 'wolkenschatten']) expect(namen(id)).toContain(w.clip);
    expect(namen('rahmen')).toEqual(karte.frame.corners);
    expect(namen('leiste')).toEqual(karte.frame.wide);
    expect(namen('schiff')).toEqual(karte.ship.directions);
    expect(namen('weiter')).toEqual(['links', 'rechts']);
    for (const f of karte.marks.fog) expect(namen('nebel')).toContain(f.clip);
    for (const r of ['sailed', 'open', 'locked']) expect(namen('perle')).toContain(karte.routeLook[r].clip);
  });

  it('jede Insel jeder Welt hat ein gemaltes Bild mit Maßen', () => {
    for (const datei of readdirSync(path.join(WURZEL, 'data/worlds')).filter((d) => d.endsWith('.json'))) {
      const welt = lies(`data/worlds/${datei}`) as { id: string; islands: { id: string }[] };
      expect(Object.keys(karte.islands[welt.id] ?? {}), datei).toEqual(welt.islands.map((i) => i.id));
      expect(karte.fallback[welt.id]?.length, datei).toBeGreaterThan(1);
    }
    const genannt = new Set([...Object.values(karte.islands).flatMap((w) => Object.values(w)), ...Object.values(karte.fallback).flat()]);
    expect([...genannt].sort()).toEqual(Object.keys(INSELN).sort());
    expect(Object.keys(karte.radius).sort()).toEqual(Object.keys(INSELN).sort());
  });

  it('Meer und Küste sind so breit wie in den Daten und unbeschnitten', () => {
    for (const k of [karte.background.sea, karte.background.coast]) {
      expect(k.width).toBe(KACHELBREITE);
      expect(stuecke.find((s) => s.id === `seekarte/${k.piece}`)?.ring).toBe(true);
    }
  });

  it('das Meer kachelt waagerecht ohne Naht', { timeout: 120_000 }, () => {
    expect(naht(malemeer(BREIT.h - BREIT.hh))).toBeLessThan(1.6);
  });

  it('eine Bildhälfte zeigt keine Welle und keine Küste doppelt', () => {
    expect(KACHELBREITE).toBeGreaterThan((BREIT.w * karte.split.height) / (BREIT.h / 2));
  });

  it('am Horizont geht der Himmel ohne Kante ins Wasser über', () => {
    const himmel = malehimmel(BREIT), licht = malelicht(BREIT), saum = BREIT.hh - DUNSTHOEHE, dunkel = [0.04, 0.23, 0.29];
    // Hinter dem Dunst ist die Kante zwischen Himmel und Wasser verschwunden, sogar gegen tiefes Meer statt der hellen Ferne
    const farbe = (x: number, y: number, c: number) => {
      const l = (Math.floor((y - saum) * LICHTDICHTE) * licht.w + Math.floor(x * LICHTDICHTE)) * 4, grund = y < BREIT.hh ? himmel.d[(y * himmel.w + x) * 4 + c] : dunkel[c];
      return licht.d[l + c] + grund * (1 - licht.d[l + 3]);
    };
    for (let x = 10; x < BREIT.w; x += 95) for (let c = 0; c < 3; c++) expect(Math.abs(farbe(x, BREIT.hh - 1, c) - farbe(x, BREIT.hh, c)), `x ${x}`).toBeLessThan(0.03);
  });

  it('die ferne Küste kachelt waagerecht ohne Naht', () => {
    const b = malekueste(KACHELBREITE, 64);
    expect(sprung(b, b.w - 1, 0)).toBeLessThan(0.05);
  });
});
