// Wächter der gemalten Mine: Alles, was `data/painted/mine.json` nennt, wird hier gemalt, Gerüste halten Abstand, und Lampen und Grafikspeicher bleiben im Rahmen.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASSSTAB } from '../../core';
import { tiefenHinterDemWeg, type Schichten } from '../../layers';
import { stuecke } from './index';

const WURZEL = resolve(import.meta.dirname, '../../../..');
const DATEN = resolve(WURZEL, 'data/painted/mine.json');
/** Gerenderte Blätter sind nicht eingecheckt: Den Speicher prüft der Test nur, wo sie vorliegen. */
const BLAETTER = resolve(WURZEL, 'public/grafik/gemalt');
/** Grenze aus AC-02 in MiB. */
const GRENZE = 80;
/** Punktlichter je Zelle, und davon ein Rest für Feuer, Bauten und Geschosse. */
const LICHTER = 24, REST = 6;

const ids = stuecke.map((s) => s.id);

interface Zeile { kind: string; piece?: string; family?: string; scroll?: number; step?: number; clear?: number; lamp?: { radius: number }; also?: { piece: string } }
interface Daten { far: Zeile[]; rows: Record<'mid' | 'near' | 'path' | 'over', Zeile[]>; ground: Zeile[]; front: Zeile[] }
const lies = (): Daten => JSON.parse(readFileSync(DATEN, 'utf8')) as Daten;
const name = (z: Zeile): string => z.piece ?? z.family ?? '';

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

describe('gemalte Mine', () => {
  it('nennt jedes Stück genau einmal in der Gruppe mine', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^mine\/[a-z-]+(-\d+)?$/.test(id))).toEqual([]);
  });

  it('zählt Familien lückenlos ab 1', () => {
    for (const [familie, zahlen] of familien()) expect(zahlen, familie).toEqual(zahlen.map((_z, i) => i + 1));
  });

  it('malt voll oder halb, nur ganz Weiches gröber, und dreht das Förderrad in zwölf Bildern', () => {
    expect(stuecke.filter((s) => (s.masstab ?? MASSSTAB) < MASSSTAB / 2).map((s) => s.id).sort()).toEqual(['mine/schacht', 'mine/schein-buehne', 'mine/schein-fern', 'mine/schein-gross']);
    expect(stuecke.filter((s) => ![MASSSTAB, MASSSTAB / 2, MASSSTAB / 4, MASSSTAB / 8].includes(s.masstab ?? MASSSTAB)).map((s) => s.id)).toEqual([]);
    expect(stuecke.find((s) => s.id === 'mine/foerderrad')?.bewegungen.ruhe.frames).toBe(12);
  });

  it('zeigt hinter dem Weg mindestens drei Schichten der Mine in verschiedener Tiefe', () => {
    expect(tiefenHinterDemWeg(lies() as Schichten, ids).length).toBeGreaterThanOrEqual(3);
  });

  it('hält Gerüste, Galgen, Pfähle und Halden von Bauplätzen, Rohstoffen, Portalen und Ausgängen fern', () => {
    const d = lies(), stehend = ['mine/stuetzwerk', 'mine/galgen', 'mine/laternenpfahl', 'mine/halde'];
    for (const s of stehend) expect([...d.rows.near, ...d.rows.path].find((z) => name(z) === s)?.clear, s).toBeGreaterThanOrEqual(2);
  });

  it(`lässt von ${LICHTER} Punktlichtern je Zelle ${REST} für Feuer und Bauten frei`, () => {
    const d = lies(), lampen = [...d.rows.near, ...d.rows.path].filter((z) => z.lamp);
    expect(lampen.length).toBeGreaterThan(0);
    expect(lampen.reduce((s, z) => s + Math.ceil((1920 + 2 * (z.lamp?.radius ?? 0)) / (z.step ?? 1)) + 1, 0)).toBeLessThanOrEqual(LICHTER - REST);
  });

  it('malt alles, was das Spiel nennt, und nichts umsonst', () => {
    const namen = new Set(genannt(lies()).filter((n) => n.startsWith('mine/'))), bekannt = new Set([...ids, ...[...familien().keys()].map((n) => `${n}-*`)]);
    expect([...namen].filter((n) => !bekannt.has(n))).toEqual([]);
    expect(ids.filter((id) => !namen.has(id) && !namen.has(id.replace(/\d+$/, '*')))).toEqual([]);
  });

  it.skipIf(!ids.every((id) => existsSync(resolve(BLAETTER, id, 'manifest.json'))))(`bleibt unter ${GRENZE} MiB Grafikspeicher`, () => {
    expect(ids.reduce((s, id) => s + speicher(id), 0)).toBeLessThan(GRENZE);
  });
});
