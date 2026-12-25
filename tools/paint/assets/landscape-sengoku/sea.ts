// Das Seto-Binnenmeer, Art „fern“: helle Wasserfläche mit bewaldeten Inseln, einem Torii im Seichten und weißen Segeln.
import { fbm, glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringweg } from '../landscape/common';
import { ruhig } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';
import { ferntorii, segelboot } from './farBuildings';
import { fernkiefer } from './pines';

const OBEN = 370;
/** Wasserkante am Horizont in Bildzeilen. */
const HORIZONT = 502;

/** Insel: Mitte, halbe Breite, Höhe, Fuß in Bildzeilen, Dunst. */
type Insel = [number, number, number, number, number];
const INSELN: Insel[] = [
  [120, 230, 62, 512, 0.42], [560, 120, 34, 510, 0.5], [980, 260, 40, 511, 0.46], [1420, 170, 70, 513, 0.4], [1900, 280, 48, 512, 0.45], [2360, 150, 78, 513, 0.38], [2800, 240, 42, 510, 0.48], [3240, 190, 66, 513, 0.4], [3600, 130, 30, 510, 0.5],
  [330, 150, 58, 532, 0.12], [760, 84, 34, 540, 0.08], [1650, 170, 66, 534, 0.1], [2080, 76, 30, 542, 0.06], [2580, 160, 54, 533, 0.12], [3020, 96, 44, 540, 0.08], [3440, 130, 52, 536, 0.1],
];

/** Umriss: runder Rücken, unten steile Klippe. */
const ruecken = (u: number, seed: number) => (1 - Math.abs(u) ** 2.4) ** 0.8 * (0.78 + 0.5 * (fbm(u * 2.2 + 5, seed, 3, seed) - 0.3));

export function wasser(b: Tonbild): void {
  b.fuelle((x, j) => {
    const tief = j + OBEN - HORIZONT;
    if (tief < 0) return null;
    const weit = 30 + tief * 1.4, welle = ringfbm(x, tief, BREITE, weit, 1.6 + tief * 0.03, 3, 41) - 0.5, bahn = ringfbm(x, tief, BREITE, 260, 14, 2, 42) - 0.5;
    return [klemme(0.6 + welle * 0.34 + bahn * 0.36 - tief * 0.0012), 0.5, klemme(0.62 - tief * 0.006, 0.2, 0.7), klemme(tief)];
  });
}

function insel(b: Tonbild, [mx, halb, hoch, fuss, dunst]: Insel, nr: number): void {
  const r = zufall(nr * 31 + 7), f = ruhig(4, 0.3), linie = (u: number) => fuss - hoch * Math.max(0, ruecken(u, nr + 3)), mit = (t: number, l: number, y: number): [number, number, number] => { const [a, c] = f(t, l); return [a * 0.62, c, klemme(dunst + 0.3 * glatt(18, 0, fuss - y))]; };
  for (let k = -halb; k <= halb; k++) {
    const u = k / halb, oben = linie(u), x = mx + k;
    for (let y = Math.floor(oben); y <= fuss; y++) {
      const t = (y - oben) / Math.max(4, fuss - oben), fels = glatt(0.66, 0.8, t + (ringfbm(x, y, BREITE, 20, 9, 2, 5) - 0.5) * 0.4), hang = ruecken(u + 0.03, nr + 3) - ruecken(u - 0.03, nr + 3), korn = ringfbm(x, y, BREITE, 7, 5, 3, 6) - 0.5;
      b.punkt(x, y - OBEN, [klemme(0.17 + korn * 0.24 + fels * (0.32 + korn * 0.4)), pm(klemme(-hang * 3 + korn, -0.8, 0.8)), klemme(dunst + 0.25 * glatt(12, 0, fuss - y))], klemme(y - oben + 0.5));
    }
  }
  for (let i = 0; i < halb * 0.62; i++) {
    const u = (r() * 2 - 1) * 0.93, tief = r() ** 1.6, y = linie(u) + tief * (fuss - linie(u)) * 0.6 + 2;
    fernkiefer(b, mx + u * halb, y - OBEN, 8 + hoch * 0.13 + r() * 7, (t, l) => mit(t, l, y), i * 13 + nr);
  }
  // Spiegelung und Brandung
  for (let i = 0; i < halb * 0.8; i++) {
    const u = r() * 2 - 1, y = fuss + 1 + r() * hoch * 0.4;
    b.strich(mx + u * halb, y - OBEN, 0, 5 + r() * 12, 0.7 + r() * 0.5, [i % 4 ? 0.3 : 0.86, 0.5, dunst + 0.1], i % 4 ? 0.34 * (1 - (y - fuss) / (hoch * 0.45)) : 0.5 * glatt(5, 1, y - fuss), i, { form: 1 });
  }
}

export function inselmeer(): Ebenen {
  const b = new Tonbild(BREITE, FERNE_UNTEN - OBEN, true), r = zufall(47), gerade = (d: number) => (t: number, l: number): [number, number, number] => [klemme(t), pm(l), d];
  wasser(b);
  INSELN.forEach((q, i) => insel(b, q, i));
  for (const [x, y, h] of [[1120, 548, 40], [2290, 546, 34], [3730, 550, 42]]) {
    for (let i = 0; i < 14; i++) b.strich(x + (i % 2 ? 1 : -1) * h * 0.42 + (r() - 0.5) * 7, y - OBEN + 1 + i * 1.3, 0, 3 + r() * 5, 0.7, [0.16, 0.5, 0.1], 0.6 * (1 - i / 16), i, { form: 1 });
    ferntorii(b, x, y - OBEN, h, 0.1, gerade(0.06));
  }
  for (const [x, y, s] of [[890, 526, 13], [935, 520, 9], [1290, 531, 15], [2180, 522, 10], [2740, 548, 17], [3340, 524, 11], [3560, 552, 16], [480, 548, 16]]) if (INSELN.every(([mx, w, , f]) => Math.abs(ringweg(x, mx)) > w || y > f)) segelboot(b, x, y - OBEN, s, gerade(0.12));
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}

