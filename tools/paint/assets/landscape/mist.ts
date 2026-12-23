// Nebel als Panorama: zwei Schwaden übereinander. Die Deckkraft trägt die Dichte, die Farbe gibt das Spiel.
import { glatt, klemme, ringfbm, Bild, type Ebenen } from '../../core';

const W = 1920;
const H = 160;
/** Schwaden: Bildzeile, halbe Höhe, Dichte, Zufall. */
const SCHWADEN: [number, number, number, number][] = [[58, 25, 0.62, 3], [114, 17, 0.74, 14]];

function dichte(x: number, y: number, [mitte, hoehe, deck, seed]: [number, number, number, number]): number {
  const zug = ringfbm(x, y, W, 90, 40, 2, seed + 3) * 210, n = ringfbm(x + zug, y, W, 210, 34, 4, seed);
  return Math.exp(-(((y - mitte) / hoehe) ** 2)) * deck * glatt(0.15, 0.85, n) * 1.35;
}

export function nebel(): Ebenen {
  const rand = (y: number) => glatt(0, 14, y) * glatt(H - 1, H - 15, y);
  const b = new Bild(W, H).fuelle((x, y) => {
    const a = SCHWADEN.reduce((rest, s) => rest * (1 - klemme(dichte(x, y, s), 0, 0.96)), 1);
    return [0.5, 0.5, 0.5, (1 - a) * rand(y)];
  });
  return { farbe: b, fx: 0, fy: 146 };
}
