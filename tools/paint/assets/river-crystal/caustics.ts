// Lichtnetze auf dem Grund: Licht, das die Wellen bündeln. Offene, verschieden starke Strähnen statt geschlossener Maschen, in Flecken,
// am Ufer hell und zur Flussmitte hin aus. Zwei verschieden breite Lagen ziehen gegeneinander, darum wiederholt sich ihr Bild nicht; volle Farbe, wird addiert.
import { Bild, glatt, hex, ringfbm, type Ebenen } from '../../core';
import { GEH } from '../river/common';

const OBEN = 676, H = 78, LICHT = hex('#9be9f2');

/** Eine Lage: Seed, Breite, Länge der Strähnen quer und längs in halben Punkten, Stärke. */
export interface Netz { seed: number; breit: number; sx: number; sy: number; k: number }
export const NETZE: readonly Netz[] = [{ seed: 811, breit: 1040, sx: 40, sy: 1, k: 0.8 }, { seed: 857, breit: 832, sx: 64, sy: 1.5, k: 0.6 }];

export function netz({ seed, breit: B, sx, sy, k }: Netz): Ebenen {
  const b = new Bild(B, H), R = (x: number, y: number, lx: number, ly: number, o: number, s: number) => ringfbm(((x % B) + B) % B, y, B, lx, ly, o, seed + s) - 0.5;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < B; x++, i += 4) {
    // Verkürzung: hinten liegen die Strähnen dichter übereinander
    const v = Math.log(1 + y / 22) * 6, wx = x + R(x, v, 70, 2.4, 2, 1) * 60, wv = v + R(x, v, 52, 2, 2, 2) * 2.4;
    const grat = 1 - Math.min(1, Math.abs(R(wx, wv, sx, sy, 2, 3)) * 12), fein = 1 - Math.min(1, Math.abs(R(wx, wv, sx * 0.55, sy * 0.6, 2, 4)) * 15);
    const fleck = glatt(-0.02, 0.16, R(x, y, 120, 24, 2, 5)), staerke = 0.4 + 0.6 * glatt(-0.1, 0.12, R(x, v, 26, 1.2, 2, 6));
    const a = k * (grat ** 2.2 * staerke + 0.5 * fein ** 2.4) * (0.12 + 0.88 * fleck) * glatt(1, 9, y) * glatt(H - 2, 30, y);
    for (let c = 0; c < 3; c++) b.d[i + c] = Math.min(1, LICHT[c] * a);
    b.d[i + 3] = Math.min(1, a);
  }
  return { farbe: b, fx: 0, fy: (GEH - OBEN) / 2 };
}
