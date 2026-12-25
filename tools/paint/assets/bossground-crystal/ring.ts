// Die Riesendruse: ein Felsring, aus dem Riesenkristalle nach außen brechen; innen offen, dort schwebt das Herz.
import { hash2, mix, type Ebenen } from '../../core';
import { haufen, type Klotz } from '../depths/common';
import { Bau } from '../shared/build/sheet';
import { bueschel, edel, EIS, FELS, ROSA, TIEF, VIOLETT } from './gem';
import { MITTE } from './heart';

const ort = (a: number, r: number): [number, number] => [MITTE.x + Math.sin(a) * r, MITTE.y - Math.cos(a) * r];

/** Kranz nach außen: Winkel (0 oben), Länge, Breite. Hinten lange dunkle, davor kürzere helle. */
const HINTEN: [number, number, number][] = [[0.06, 196, 58], [-0.36, 186, 52], [0.44, 190, 54], [-0.8, 214, 58], [0.86, 206, 56], [-1.2, 190, 50], [1.24, 196, 52], [-1.62, 168, 44], [1.6, 160, 42]];
const VORN: [number, number, number][] = [[-0.16, 150, 40], [0.26, 136, 36], [-0.58, 152, 42], [0.64, 150, 40], [-1, 146, 38], [1.04, 150, 40], [-1.42, 126, 34], [1.44, 130, 36], [-1.86, 104, 30], [1.88, 100, 30]];

export function druse(): Ebenen {
  const b = new Bau(720, 600, 20);
  for (const [i, [a, l, w]] of HINTEN.entries()) edel(b, [...ort(a, 138), l * (0.86 + 0.26 * hash2(i, 3)), w, a + (hash2(i, 2) - 0.5) * 0.2, 10 + i], i % 3 === 1 ? VIOLETT : TIEF, 0.5, 0.18);
  for (const [i, [a, l, w]] of VORN.entries()) edel(b, [...ort(a, 140), l, w, a + (hash2(i, 4) - 0.5) * 0.12, 30 + i], i % 4 === 2 ? VIOLETT : EIS, 0.62, 0.16);
  // Sockel und Ring aus dunklem Fels
  haufen(b, [[-150, 8, 190, 128, 20, 71], [156, 8, 196, 134, 20, 72], [-60, 8, 170, 104, 18, 73], [66, 8, 170, 100, 18, 74], [0, 9, 150, 80, 18, 75]] as Klotz[], FELS);
  const n = 19, klotz: Klotz[] = [];
  for (let i = 0; i < n; i++) { const a = mix(-2.72, 2.72, i / (n - 1)), s = 58 + 24 * hash2(i, 6), [x, y] = ort(a, 157 + (hash2(i, 7) - 0.5) * 12); klotz.push([x, y + s * 0.5, s * 1.12, s, 15, 90 + i * 3]); }
  haufen(b, klotz.sort((p, q) => p[1] - q[1]), FELS);
  // Zähne der Druse: kleine Kristalle, die nach innen zum Herzen zeigen
  for (let i = 0; i < 27; i++) {
    const a = mix(-2.9, 2.9, i / 26) + (hash2(i, 8) - 0.5) * 0.1, l = 26 + 28 * hash2(i, 9), [x, y] = ort(a, 146);
    edel(b, [x, y, l, 11 + 6 * hash2(i, 10), a + Math.PI + (hash2(i, 11) - 0.5) * 0.5, 150 + i], i % 3 ? EIS : VIOLETT, 0.7, 0.6);
  }
  bueschel(b, -196, 8, 150, 150, 8, 210, [EIS, TIEF, VIOLETT], 0.55);
  bueschel(b, 206, 8, 156, 136, 8, 240, [EIS, VIOLETT, TIEF], 0.55);
  bueschel(b, 0, -58, 96, 58, 9, 270, [EIS, VIOLETT], 0.8);
  haufen(b, [[-96, 11, 76, 34, 14, 301], [92, 11, 84, 38, 14, 302], [-14, 12, 66, 26, 12, 303], [272, 11, 60, 26, 12, 304], [-276, 11, 58, 28, 12, 305]] as Klotz[], FELS);
  b.licht(MITTE.x, MITTE.y, 330, 1.15, 'herz', ROSA);
  return b.fertig();
}
