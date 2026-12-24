// Zauber von Zauberer und Tank: Das Spiel sucht die Bewegungen beim Namen, der Grafikspeicher ist knapp, und kein Zauber darf am Blattrand abreißen.
import { describe, expect, it } from 'vitest';
import { packe } from '../../core/pack';
import type { Bild, Ebenen, Stueck } from '../../core';
import { stuecke as zauberer } from './mage';
import { stuecke as tank } from './tank';

const ALLE = [...zauberer, ...tank], SCHUTZ = ['auf', 'stand', 'ab'];
const SOLL: Record<string, string[]> = {
  feuerball: ['kugel', 'einschlag'], eiswall: SCHUTZ, gewitter: ['wolke', 'regen', 'blitz-1', 'blitz-2', 'blitz-3', 'einschlag'], meteor: ['brocken', 'einschlag'],
  spott: ['ruf', 'krone'], schildstoss: ['stoss'], eisenwall: SCHUTZ, 'letztes-gefecht': SCHUTZ,
};
/** Grafikspeicher aller acht Blätter: Farbe und Glut, mit Verkleinerungen. */
const GRENZE_MIB = 100;

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}

/** Das erste Bild und eins bald danach je Bewegung: Alle Bilder zu malen dauert über eine Minute. */
const proben = (st: Stueck) => Object.entries(st.bewegungen).map(([name, b]) => ({ name, b, bilder: [0, Math.floor(b.frames / 6)].map((i): Ebenen => b.male(i, b.frames)) }));

describe('Zauber von Zauberer und Tank', () => {
  it('alle Bewegungen des Vertrags sind da', () => {
    expect(Object.fromEntries(ALLE.map((s) => [s.id.replace('zauber/', ''), Object.keys(s.bewegungen)]))).toEqual(SOLL);
  });

  it('Rand leer, Speicher unter der Grenze', { timeout: 120_000 }, () => {
    let mib = 0;
    const gerissen: string[] = [];
    for (const st of ALLE) for (const { name, b, bilder } of proben(st)) {
      for (const e of bilder) if (!(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0) <= 0.03)) gerissen.push(`${st.id} ${name}`);
      const { frameW, frameH, bilder: blaetter } = packe(bilder, st.masstab ?? 1), spalten = Math.min(b.frames, Math.floor(4096 / frameW));
      mib += (frameW * spalten * frameH * Math.ceil(b.frames / spalten) * 4 * Object.keys(blaetter).length * 4) / 3 / 2 ** 20;
    }
    expect(gerissen).toEqual([]);
    expect(mib).toBeLessThan(GRENZE_MIB);
  });
});
