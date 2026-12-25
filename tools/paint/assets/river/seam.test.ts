// Umlauf der Flussblätter: Ein Panorama mit `ring` wiederholt sich im Spiel. Der Schritt von der letzten zur ersten Spalte darf darum
// nicht härter sein als die Schritte zwischen zwei gewöhnlichen Nachbarspalten. Gemalt wird hier selbst: Fertige Blätter könnten alt sein.
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../core';
import { stuecke as altesUfer } from '../mine/index';
import { stuecke as hoehle } from '../river-cave/index';
import { stuecke as kristall } from '../river-crystal/index';
import { stuecke as eisen } from '../river-ironhold/index';
import { stuecke as mine } from '../river-mine/index';

const BLAETTER: Stueck[] = [...hoehle, ...mine, ...eisen, ...kristall, ...altesUfer.filter((s) => s.id === 'mine/ufer')].filter((s) => s.ring);

/** Mittlerer Unterschied der Spalten `x` und `x + 1` (umlaufend) in einem Farbkanal, in Stufen von 255. */
function schritt(b: Bild, x: number, kanal: number): number {
  let s = 0;
  for (let y = 0; y < b.h; y++) s += Math.abs(b.d[(y * b.w + x) * 4 + kanal] - b.d[(y * b.w + ((x + 1) % b.w)) * 4 + kanal]);
  return (s * 255) / b.h;
}

/** Schritt am Umlauf, geteilt durch den, unter dem 99 von 100 Nachbarspalten bleiben. */
function naht(b: Bild, kanal: number): number {
  const alle = Array.from({ length: b.w - 1 }, (_v, x) => schritt(b, x, kanal)).sort((p, q) => p - q);
  return schritt(b, b.w - 1, kanal) / Math.max(1, alle[Math.floor(alle.length * 0.99)]);
}

describe('Umlauf der Flussblätter', () => {
  it.each(BLAETTER.map((s) => [s.id, s] as const))('%s läuft ohne Naht um', { timeout: 180_000 }, (_id, s) => {
    for (const b of Object.values(s.bewegungen)) {
      const e = b.male(0, b.frames), werte = [e.farbe, e.normal, e.glut].flatMap((q) => (q ? [0, 1, 2, 3].map((k) => naht(q, k)) : []));
      expect(Math.max(...werte), werte.map((w) => w.toFixed(2)).join(' ')).toBeLessThanOrEqual(1);
    }
  });
});
