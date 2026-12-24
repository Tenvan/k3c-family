// Gegner des Eisenstollens: Das Spiel sucht die Bewegungen beim Namen, der Grafikspeicher ist knapp, und nichts darf am Blattrand abreißen.
import { describe, expect, it } from 'vitest';
import { packe } from '../../core/pack';
import type { Bild } from '../../core';
import { gegner } from './foes';

/** Grafikspeicher eines Blattsatzes aus Farbe, Normalen und Glut, mit Verkleinerungen: Der Angriff ist je Wesen der größte, das Ganze bleibt unter 60 MiB. */
const BLATT_MIB = 16, ANGRIFFE_MIB = 21;
/** Das Bild des Treffers greift am weitesten aus. Mehr zu malen dauert zu lange für einen Test. */
const TREFFER = [6, 5, 8];

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}

describe('Gegner des Eisenstollens', () => {
  it('Bewegungen, Bildzahl und Weg nach Vertrag', () => {
    expect(gegner.map((g) => g.id)).toEqual(['gegner/lavaschleim', 'gegner/eisenkaefer', 'gegner/feuergeist']);
    for (const { bewegungen: b } of gegner) {
      expect(Object.keys(b)).toEqual(['idle', 'lauf', 'angriff', 'death']);
      expect([b.idle.frames, b.death.frames]).toEqual([12, 14]);
      expect(Math.min(b.lauf.frames, b.angriff.frames)).toBeGreaterThanOrEqual(14);
      expect(b.lauf.weg).toBeGreaterThan(0);
    }
  });

  it('Angriff: Rand leer, Speicher unter der Grenze', { timeout: 30_000 }, () => {
    const blatt = gegner.map((st, i) => {
      const b = st.bewegungen.angriff, e = b.male(TREFFER[i], b.frames), { frameW, frameH, bilder } = packe([e], st.masstab ?? 1), spalten = Math.min(b.frames, Math.floor(4096 / frameW));
      expect(Object.keys(bilder)).toHaveLength(3);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 1), st.id).toBeLessThanOrEqual(0.03);
      return (frameW * spalten * frameH * Math.ceil(b.frames / spalten) * 4 * 3 * 4) / 3 / 2 ** 20;
    });
    expect(Math.max(...blatt)).toBeLessThan(BLATT_MIB);
    expect(blatt.reduce((a, b) => a + b)).toBeLessThan(ANGRIFFE_MIB);
  });
});
