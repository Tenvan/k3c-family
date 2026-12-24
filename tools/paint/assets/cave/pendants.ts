// Einzelne Tropfsteine, Art „stamm“: hängende Zapfen an einem Stück Decke und stehende Gruppen am Weg.
import { fbm, glatt, zufall, type Ebenen } from '../../core';
import { familie } from './common';
import { steher } from './dripstone';
import { alsStamm, maleFels } from './limestone';
import { Relief } from './relief';

/** Breite, Höhe der Buckel, Zapfen [Lage 0..1, Länge, halbe Breite]. */
interface Haengend { b: number; decke: number; seed: number; zapfen: readonly (readonly [number, number, number])[] }

/** So weit reicht das Stück über die Oberkante der Zelle hinaus. */
const UEBER = 60;

function haengend(q: Haengend): Ebenen {
  const h = UEBER + q.decke + Math.max(...q.zapfen.map((z) => z[1])) + 12, R = new Relief(q.b, h, -UEBER), r = zufall(q.seed);
  // Jeder Zapfen wächst aus einem eigenen Buckel, der oben in die Decke übergeht
  const kante = (x: number) => q.zapfen.reduce((s, [u, l, dick]) => s + (8 + q.decke * 0.4 + l * 0.12) * Math.exp(-(((x - u * q.b) / (dick * 1.7 + 6)) ** 2)), -34) + (fbm(x / 26, 1, 3, q.seed) - 0.5) * 22 - 40 * (1 - glatt(0, 0.1, x / q.b) * glatt(1, 0.9, x / q.b));
  R.masse((x, y) => kante(x) - y, { rund: 22, amp: 16, sx: 40, sy: 44, seed: q.seed + 1, fac: 0.25, gross: 10, k: 14 });
  q.zapfen.forEach(([u, l, dick], i) => {
    const x = u * q.b, y0 = Math.max(-UEBER, Math.min(kante(x - dick), kante(x + dick)) - 14), L = kante(x) + l - y0;
    R.zapfen({ x0: x, y0, x1: x + (r() - 0.5) * l * 0.08, y1: y0 + L, seed: q.seed * 3 + i, z: 10 + dick * 0.5, k: 6, krumm: 0.6, sink: 16, stufen: 1.1, r: (t) => dick * ((1 - t) ** 0.8 + 0.8 * Math.exp((-t * L) / (dick * 1.6))) + 0.8 });
  });
  const b = maleFels(R, { seed: q.seed + 5, moos: 0.4, blaettchen: 14, strich: 0.78, form: 0.75, fuge: 0.1, dunkel: (_x, y) => 0.7 + 0.45 * glatt(-UEBER, 200, y), werte: alsStamm });
  return { farbe: b.ebene(), fx: q.b / 2, fy: UEBER };
}

const HAENGEND: Haengend[] = [
  { b: 260, decke: 34, seed: 611, zapfen: [[0.42, 260, 21], [0.6, 120, 13], [0.28, 80, 9], [0.74, 60, 8], [0.52, 50, 6]] },
  { b: 210, decke: 26, seed: 622, zapfen: [[0.55, 190, 17], [0.36, 90, 11], [0.72, 46, 7]] },
  { b: 320, decke: 44, seed: 633, zapfen: [[0.3, 150, 14], [0.46, 330, 24], [0.62, 200, 16], [0.75, 90, 9], [0.2, 50, 7]] },
  { b: 180, decke: 22, seed: 644, zapfen: [[0.4, 120, 11], [0.62, 80, 9], [0.52, 40, 5]] },
  { b: 380, decke: 40, seed: 655, zapfen: [[0.24, 110, 12], [0.36, 60, 7], [0.55, 220, 19], [0.7, 130, 13], [0.82, 56, 7]] },
  { b: 150, decke: 24, seed: 666, zapfen: [[0.5, 240, 16], [0.34, 70, 8]] },
];

/** Stehende Gruppe: Breite und Zapfen [Lage 0..1, Höhe, halbe Breite], hinten zuerst. */
interface Stehend { b: number; seed: number; zapfen: readonly (readonly [number, number, number])[] }

const FUSS = 8;

function stehend(q: Stehend): Ebenen {
  const h = Math.max(...q.zapfen.map((z) => z[1])) * 1.05 + 10, R = new Relief(q.b, Math.ceil(h) + FUSS, -Math.ceil(h));
  q.zapfen.forEach(([u, l, dick], i) => steher(R, u * q.b, FUSS - 3 + (i % 2) * 2, l, dick, q.seed + i, 4 + i * 9));
  const b = maleFels(R, { seed: q.seed + 5, moos: 0.68, blaettchen: 40, strich: 0.6, form: 0.75, fuge: 0.1, werte: alsStamm });
  return { farbe: b.ebene(), fx: q.b / 2, fy: Math.ceil(h) };
}

const STEHEND: Stehend[] = [
  { b: 130, seed: 711, zapfen: [[0.36, 104, 19], [0.62, 62, 14], [0.8, 30, 9]] },
  { b: 90, seed: 722, zapfen: [[0.5, 58, 14], [0.75, 26, 8]] },
  { b: 170, seed: 733, zapfen: [[0.6, 124, 21], [0.38, 78, 16], [0.2, 36, 10], [0.82, 44, 10]] },
  { b: 80, seed: 744, zapfen: [[0.45, 36, 11], [0.72, 20, 7]] },
  { b: 120, seed: 755, zapfen: [[0.55, 88, 17], [0.3, 40, 11]] },
];

export const tropfsteine = [...familie('zapfen', HAENGEND, haengend), ...familie('steher', STEHEND, stehend)];
