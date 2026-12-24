// Wächter der gemalten Höhle: Alles, was `data/painted/cave.json` nennt, wird hier gemalt, und die Landschaft bleibt im Grafikspeicher klein.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASSSTAB } from '../../core';
import { tiefenHinterDemWeg, type Schichten } from '../../layers';
import { stuecke } from './index';

const WURZEL = resolve(import.meta.dirname, '../../../..');
const DATEN = resolve(WURZEL, 'data/painted/cave.json');
/** Gerenderte Blätter sind nicht eingecheckt: Den Speicher prüft der Test nur, wo sie vorliegen. */
const BLAETTER = resolve(WURZEL, 'public/grafik/gemalt');
/** Grenze aus AC-12 in MiB. */
const GRENZE = 80;

const ids = stuecke.map((s) => s.id);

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

describe('gemalte Höhle', () => {
  it('nennt jedes Stück genau einmal in der Gruppe hoehle', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^hoehle\/[a-z-]+(-\d+)?$/.test(id))).toEqual([]);
  });

  it('zählt Familien lückenlos ab 1', () => {
    for (const [name, zahlen] of familien()) expect(zahlen, name).toEqual(zahlen.map((_z, i) => i + 1));
  });

  it('hat je Tiefe vier Säulen und einen Wasserfall aus vier Bildern', () => {
    for (const tiefe of ['tief', 'mitte', 'vorn']) expect(familien().get(`hoehle/saeule-${tiefe}`)).toHaveLength(4);
    expect(stuecke.find((s) => s.id === 'hoehle/wasserfall')?.bewegungen.ruhe.frames).toBe(4);
  });

  it.skipIf(!existsSync(DATEN))('öffnet alle 130 bis 150 Units ein Loch in einer von drei Formen und hält die Lichtbahn frei', () => {
    const d = JSON.parse(readFileSync(DATEN, 'utf8')) as { light: { every: number }; rows: { near: { family?: string; over?: number }[] } }, units = d.light.every / MASSSTAB;
    expect(units).toBeGreaterThanOrEqual(130);
    expect(units).toBeLessThanOrEqual(150);
    for (const teil of ['loch', 'loch-himmel', 'loch-ranken', 'lichtbahn']) expect(familien().get(`hoehle/${teil}`), teil).toHaveLength(3);
    // `over`: steht nur, wo die Decke zu ist, also nie zwischen Loch und Gehweg
    for (const name of ['saeule-vorn', 'zapfen', 'wurzelvorhang']) expect(d.rows.near.find((r) => r.family === `hoehle/${name}`)?.over, name).toBeGreaterThan(0);
  });

  it.skipIf(!existsSync(DATEN))('zeigt hinter dem Weg mindestens drei Schichten der Höhle in verschiedener Tiefe', () => {
    expect(tiefenHinterDemWeg(JSON.parse(readFileSync(DATEN, 'utf8')) as Schichten, ids).length).toBeGreaterThanOrEqual(3);
  });

  it('malt nur im vollen oder halben Maßstab', () => {
    expect(stuecke.filter((s) => ![MASSSTAB, MASSSTAB / 2].includes(s.masstab ?? MASSSTAB)).map((s) => s.id)).toEqual([]);
  });

  it.skipIf(!existsSync(DATEN))('malt alles, was das Spiel nennt, und nichts umsonst', () => {
    const namen = new Set(genannt(JSON.parse(readFileSync(DATEN, 'utf8'))).filter((n) => n.startsWith('hoehle/'))), bekannt = new Set([...ids, ...[...familien().keys()].map((n) => `${n}-*`)]);
    expect([...namen].filter((n) => !bekannt.has(n))).toEqual([]);
    expect(ids.filter((id) => !namen.has(id) && !namen.has(id.replace(/\d+$/, '*')))).toEqual([]);
  });

  it.skipIf(!ids.every((id) => existsSync(resolve(BLAETTER, id, 'manifest.json'))))(`bleibt unter ${GRENZE} MiB Grafikspeicher`, () => {
    expect(ids.reduce((s, id) => s + speicher(id), 0)).toBeLessThan(GRENZE);
  });
});
