// Versteck des Ninjas: hoher Busch, der vor ihm liegt, sodass vom Hockenden nur Haube und Griff herausschauen. Bauweise der Azaleen der Welt;
// ein Tonbild, seine Farbe bekommt er im Spiel aus der Laubreihe der Tageszeit.
import type { Ebenen, Stueck } from '../../core';
import { ballen } from '../landscape/foliage';
import { Tonbild } from '../landscape/toneImage';

/** Breite, Höhe und Kugeln: Lage -1..1, Halbmesser als Anteil der Höhe. */
interface Versteck { b: number; h: number; seed: number; kugeln: [number, number][] }
const VERSTECKE: Versteck[] = [
  { b: 104, h: 46, seed: 611, kugeln: [[-0.72, 0.72], [0.78, 0.76], [-0.2, 0.86], [0.36, 0.9], [0.06, 0.62]] },
  { b: 92, h: 46, seed: 634, kugeln: [[0.7, 0.78], [-0.7, 0.8], [0, 0.84], [-0.34, 0.56]] },
];

function versteckbusch(q: Versteck): Ebenen {
  const gerade = (v: number) => 2 * Math.ceil(v / 2), b = new Tonbild(gerade(q.b * 1.6) + 80, gerade(q.h * 1.4) + 64), fx = b.w / 2, fy = b.h - 24, blatt = 3.1;
  for (const [i, [u, g]] of q.kugeln.entries()) {
    const s = q.h * g;
    ballen(b, [fx + u * q.b * 0.5, fy - s * 0.62, s * 1.08, s * 0.76], Math.round((s * s * 16.2) / blatt ** 2), blatt, q.seed + i, { hell: 1, haengt: -0.2, tiefen: 0.1, bis: fy + 4 });
  }
  return { farbe: b.ebene(), fx, fy };
}

export const versteck: Stueck = { id: 'objekte/versteckbusch', roh: true, bewegungen: Object.fromEntries(VERSTECKE.map((q, i) => [`busch-${i + 1}`, { frames: 1, fps: 1, male: () => versteckbusch(q) }])) };
