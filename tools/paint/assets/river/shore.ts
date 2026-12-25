// Ufer eines Flusses als Panorama der Art „ufer“: eine Masse von der Kante des Wegs bis unter die Wasserlinie, nach unten dunkler und nass.
import { klemme, mix, zufall, type Ebenen } from '../../core';
import { maleFels, type Malart, type Stelle } from '../cave/limestone';
import { Relief, type Masse } from '../cave/relief';
import type { Werte } from '../landscape/toneImage';
import { BREITE, GEH, spalte } from './common';

/** Oberste Bildzeile und Höhe des Streifens. */
const OBEN = 634, HOCH = 92;

export interface Ufer {
  seed: number;
  /** Kante gegen den Weg und Wasserlinie je Spalte. */
  kante: Float32Array; wasser: Float32Array;
  masse: Omit<Masse, 'seed'>;
  /** Steine, Sinter und anderes, das aus der Masse wächst. */
  dazu: (R: Relief, r: () => number) => void;
  malart: Pick<Malart, 'moos' | 'strich' | 'fuge'>;
  /** Kanalwerte; `tief` = 0 an der Kante, 1 an der Wasserlinie. */
  werte: (q: Stelle, tief: number) => Werte;
}

/** Lage zwischen Kante (0) und Wasserlinie (1). */
export const tiefe = (q: Pick<Ufer, 'kante' | 'wasser'>, x: number, y: number): number => {
  const i = spalte(x);
  return klemme((y - q.kante[i]) / (q.wasser[i] - q.kante[i]));
};

export function maleUfer(q: Ufer): Ebenen {
  const R = new Relief(BREITE, HOCH, OBEN, true);
  R.masse((x, y) => Math.min(y - q.kante[spalte(x)], q.wasser[spalte(x)] + 6 - y), { ...q.masse, seed: q.seed });
  q.dazu(R, zufall(q.seed + 1));
  const b = maleFels(R, { ...q.malart, seed: q.seed + 2, zuwachs: true, dunkel: (x, y) => mix(1.08, 0.62, tiefe(q, x, y)), werte: (s) => q.werte(s, tiefe(q, s.x, s.y)) });
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}

/** Steine an der Wasserlinie: große mit kleinen daneben, in ungleichen Abständen. */
export function ufersteine(R: Relief, wasser: Float32Array, r: () => number, o: { abstand: number; gross: number; seed: number }): void {
  for (let x = 24, n = 0; x < BREITE - 24; x += o.abstand * (0.2 + r() ** 2 * 2.4), n++) {
    const s = 6 + r() ** 2.4 * o.gross, y = wasser[spalte(x)];
    R.stein(x, y + 2 - s * 0.35 - r() * 14, s * 1.4, s * 0.8, o.seed + n, 58);
    for (let k = 0; k < 4; k++) {
      const u = x + (r() - 0.5) * s * 5;
      R.stein(u, wasser[spalte(u)] + 1 - r() * 6, 2.5 + r() * 6, 2 + r() * 4, o.seed + 1000 + n * 5 + k, 62);
    }
  }
}
