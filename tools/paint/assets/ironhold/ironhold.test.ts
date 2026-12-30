// Wächter des gemalten Eisenstollens: Alles, was `data/painted/ironhold.json` nennt, wird hier gemalt, die Lava auf dem Weg ist genau so
// breit wie die Schadenszone der Simulation, und die Landschaft bleibt im Grafikspeicher klein.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASSSTAB, type Ebenen } from '../../core';
import { ZONE_UNITS } from './hazard';
import { tiefenHinterDemWeg, type Schichten } from '../../layers';
import { stuecke } from './index';

const WURZEL = resolve(import.meta.dirname, '../../../..');
/** Gerenderte Blätter sind nicht eingecheckt: Den Speicher prüft der Test nur, wo sie vorliegen. */
const BLAETTER = resolve(WURZEL, 'public/grafik/gemalt');
/** Grenze aus B-1364 in MiB. */
const GRENZE = 80;

const lies = <T>(datei: string): T => JSON.parse(readFileSync(resolve(WURZEL, datei), 'utf8')) as T;
const ids = stuecke.map((s) => s.id);
const DATEN = lies<{ light: { x: number; y: number; every: number; scroll: number }; places: { lava: { piece: string }[] } }>('data/painted/ironhold.json');

/** Alle Werte der Felder `piece` und `family` im Baum, Familien mit Stern. */
function genannt(q: unknown): string[] {
  if (Array.isArray(q)) return q.flatMap(genannt);
  if (!q || typeof q !== 'object') return [];
  return Object.entries(q).flatMap(([k, v]) => (typeof v !== 'string' ? genannt(v) : k === 'piece' ? [v] : k === 'family' ? [`${v}-*`] : []));
}

const familien = (): Map<string, number[]> => {
  const m = new Map<string, number[]>();
  for (const id of ids) {
    const t = /^(.+)-(\d+)$/.exec(id);
    if (t) m.set(t[1], [...(m.get(t[1]) ?? []), Number(t[2])]);
  }
  return m;
};

interface Blatt { frames: number; spalten: number; frameW: number; frameH: number; normalen?: string; glut?: string }

/** Grafikspeicher eines Stücks in MiB: vier Byte je Punkt, dazu Verkleinerungen. */
function speicher(id: string): number {
  const m = JSON.parse(readFileSync(resolve(BLAETTER, id, 'manifest.json'), 'utf8')) as { animationen: Record<string, Blatt> };
  const punkte = Object.values(m.animationen).reduce((s, a) => s + a.frameW * a.spalten * a.frameH * Math.ceil(a.frames / a.spalten) * (1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0)), 0);
  return (punkte * 4 * 21) / 16 / 2 ** 20;
}

const stueck = (id: string) => {
  const s = stuecke.find((q) => q.id === id);
  if (!s) throw new Error(`${id} fehlt`);
  return s.bewegungen.ruhe;
};

/** Linke und rechte Kante der deckenden Fläche in der Zeile y (Punkte ab Gehlinie), ab der Mitte des Stücks in Units. */
function kanten({ farbe, fx, fy }: Ebenen, y: number): [number, number] {
  const z = Math.round(fy + y), deckt = Array.from({ length: farbe.w }, (_v, x) => farbe.d[(z * farbe.w + x) * 4 + 3] > 0.5);
  return [(deckt.indexOf(true) - fx) / MASSSTAB, (deckt.lastIndexOf(true) + 1 - fx) / MASSSTAB];
}

describe('gemalter Eisenstollen', () => {
  it('nennt jedes Stück genau einmal in der Gruppe eisen', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^eisen\/[a-z-]+(-\d+)?$/.test(id))).toEqual([]);
  });

  it('zählt Familien lückenlos ab 1', () => {
    for (const [name, zahlen] of familien()) expect(zahlen, name).toEqual(zahlen.map((_z, i) => i + 1));
  });

  it('malt jeden Hochofen in beiden Bauformen, samt Maul, Fällen und Schein', () => {
    for (const teil of ['ofen', 'ofen-maul', 'ofen-lippe', 'ofenschein', 'lavafall-links', 'lavafall-rechts']) expect(familien().get(`eisen/${teil}`), teil).toHaveLength(2);
    expect(stueck('eisen/lavafall-links-1').frames).toBe(6);
  });

  it('deckt mit der Lava auf Weg und Kaimauer genau die Schadenszone', () => {
    const breite = lies<{ lava: { widthUnits: number } }>('data/biomes/ironhold.json').lava.widthUnits;
    expect(ZONE_UNITS).toBe(breite);
    for (const [id, zeilen] of [['eisen/lava-weg', [-26, 0, 14]], ['eisen/lava-ufer', [20, 40, 60]]] as const) {
      const { frames, male } = stueck(id);
      for (const i of [0, frames >> 1]) for (const y of zeilen) {
        const [l, r] = kanten(male(i, frames), y);
        expect(Math.abs(l + breite / 2), `${id} Bild ${i}, Zeile ${y}, links`).toBeLessThan(0.1);
        expect(Math.abs(r - breite / 2), `${id} Bild ${i}, Zeile ${y}, rechts`).toBeLessThan(0.1);
      }
    }
    expect(DATEN.places.lava.slice(0, 2).map((r) => r.piece)).toEqual(['eisen/lava-weg', 'eisen/lava-ufer']);
  });

  it('zeigt die Lava auf dem Weg hell genug, um sie sofort zu sehen', () => {
    const { frames, male } = stueck('eisen/lava-weg'), { farbe, fx, fy } = male(0, frames);
    let s = 0, n = 0;
    for (let y = fy - 28; y < fy + 16; y++) for (let x = Math.ceil(fx - 175); x < fx + 175; x++) {
      const i = (Math.round(y) * farbe.w + x) * 4;
      s += farbe.d[i] - farbe.d[i + 2];
      n++;
    }
    expect(s / n, 'Rot minus Blau im Mittel').toBeGreaterThan(0.45);
  });

  it('zeigt hinter dem Weg mindestens drei Schichten des Eisenstollens in verschiedener Tiefe', () => {
    expect(tiefenHinterDemWeg(lies<Schichten>('data/painted/ironhold.json'), ids).length).toBeGreaterThanOrEqual(3);
  });

  it('hält die Pfeiler von Bauplätzen, Rohstoffen, Portalen und Ausgängen fern', () => {
    const { rows } = lies<{ rows: Record<'near' | 'path', { family?: string; clear?: number }[]> }>('data/painted/ironhold.json');
    for (const s of ['eisen/pfeiler-mitte', 'eisen/pfeiler-vorn']) expect([...rows.near, ...rows.path].find((z) => z.family === s)?.clear, s).toBeGreaterThanOrEqual(2);
  });

  it('malt nur im vollen oder halben Maßstab', () => {
    expect(stuecke.filter((s) => ![MASSSTAB, MASSSTAB / 2, MASSSTAB / 4].includes(s.masstab ?? MASSSTAB)).map((s) => s.id)).toEqual([]);
  });

  it('malt alles, was das Spiel nennt, und nichts umsonst', () => {
    const namen = new Set(genannt(DATEN).filter((n) => n.startsWith('eisen/'))), bekannt = new Set([...ids, ...[...familien().keys()].map((n) => `${n}-*`)]);
    expect([...namen].filter((n) => !bekannt.has(n))).toEqual([]);
    expect(ids.filter((id) => !namen.has(id) && !namen.has(id.replace(/\d+$/, '*')))).toEqual([]);
  });

  it.skipIf(!ids.every((id) => existsSync(resolve(BLAETTER, id, 'manifest.json'))))(`bleibt unter ${GRENZE} MiB Grafikspeicher`, () => {
    expect(ids.reduce((s, id) => s + speicher(id), 0)).toBeLessThan(GRENZE);
  });
});
