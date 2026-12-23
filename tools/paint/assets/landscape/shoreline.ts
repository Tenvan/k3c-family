// Verlauf des Ufers über die ganze Panoramabreite. Wiese, Grasnarbe und Ufer malen auf denselben Linien und passen darum aufeinander.
import { ringfbm, zufall } from '../../core';
import { BREITE, ringkamm, ringweg, sanft } from './common';

/** Lange Schwünge mit einem Hauch Unruhe. */
const linie = (p: [number, number][], amp: number, seed: number) => sanft(ringkamm(p, amp, seed), 28).map((v, x) => v + (ringfbm(x, 9, BREITE, 24, 1, 2, 3) - 0.5) * 3);

/** Oberkante der Wiese gegen das Tal. */
export const WIESE = ringkamm([[0, 588], [300, 584], [620, 590], [900, 596], [1250, 600], [1500, 594], [1880, 585], [2200, 592], [2520, 599], [2800, 593], [3100, 586], [3400, 595], [3650, 592]], 10, 21);
/** Uferkante: Hier endet die Grasnarbe. */
export const NARBE = linie([[0, 641], [170, 650], [390, 636], [590, 646], [770, 635], [960, 647], [1120, 638], [1265, 651], [1420, 636], [1610, 648], [1790, 637], [1960, 646],
  [2150, 652], [2330, 637], [2500, 647], [2690, 636], [2870, 647], [3040, 638], [3220, 649], [3440, 651], [3600, 636], [3740, 646]], 5, 61);
/** Wasserlinie. */
export const LINIE = linie([[0, 701], [160, 713], [360, 697], [590, 676], [780, 693], [960, 706], [1110, 694], [1265, 674], [1430, 693], [1610, 710], [1790, 694], [1960, 696],
  [2150, 675], [2350, 698], [2520, 712], [2700, 697], [2870, 679], [3040, 701], [3220, 709], [3440, 674], [3620, 698], [3740, 708]], 4, 62);

const BUCHTEN: [number, number, number][] = [[590, 70, 0.85], [1265, 88, 1], [2150, 112, 1], [2870, 62, 0.8], [3440, 84, 0.95]];
/** Buchten mit Kies: 1 mitten in der Bucht, 0 am steilen Ufer. */
export const bucht = (x: number) => Math.max(...BUCHTEN.map(([m, b, k]) => k * Math.exp(-((ringweg(x, m) / b) ** 2))));
/** Zufällige Stelle in einer der Buchten. */
export function inBucht(r: () => number): number {
  const [m, b] = BUCHTEN[Math.floor(r() * BUCHTEN.length)];
  return m + (r() + r() - 1) * b * 1.45;
}

/** Stein am Wasser: Lage, Größe, Höhe über der Wasserlinie, Stauchung, eigener Zufall. */
export interface Stein { x: number; y: number; s: number; flach: number; seed: number }

// Von Hand gesetzte Nester [x, Größe, Höhe]: ein großer Stein, daneben und davor kleinere, dazwischen bleibt die Uferlinie frei.
const NESTER: [number, number, number][] = [
  [22, 13, 4], [66, 7, 0], [196, 19, 8], [232, 11, 3], [386, 9, 5], [741, 24, 7], [781, 13, -2], [716, 8, 5], [868, 15, 4], [893, 8, 2], [1004, 6, 4], [1158, 9, 3], [1328, 20, 6],
  [1362, 13, 2], [1302, 8, 9], [1536, 7, 6], [1628, 22, 5], [1662, 10, 9], [1604, 9, -3], [1769, 6, 4], [1874, 15, 9], [1901, 8, 2], [2008, 8, 5], [2046, 21, 6], [2080, 12, -2],
  [2262, 18, 4], [2291, 10, 0], [2238, 7, 8], [2408, 12, 6], [2436, 6, 3], [2566, 25, 8], [2606, 14, 1], [2534, 9, 5], [2700, 7, 4], [2794, 16, 5], [2818, 9, 1], [2945, 11, 3],
  [2970, 19, 6], [3112, 8, 5], [3218, 22, 7], [3254, 12, 2], [3190, 9, 4], [3349, 14, 4], [3536, 20, 6], [3566, 11, 1], [3512, 8, 7], [3700, 13, 5], [3728, 7, 2],
];

/** Alle großen Steine samt kleinen Beisteinen, hinten zuerst. */
export const STEINE: Stein[] = (() => {
  const r = zufall(57), alle: [number, number, number][] = [];
  for (const [x, s, h] of NESTER) {
    for (let k = 0; k < (s > 12 ? 5 : 2); k++) alle.push([x + (r() < 0.5 ? -1 : 1) * s * (0.9 + r() * 1.1), s * (0.16 + 0.3 * r() ** 2), h * r() * 0.8 - r() * 4]);
    alle.push([x, s, h]);
  }
  alle.sort((a, b) => b[2] - a[2]);
  return alle.map(([x, s, h]) => ({ x, y: LINIE[Math.floor((x + BREITE) % BREITE)] + 3 - s * 0.3 - h, s, flach: 0.55 + r() * 0.25, seed: r() * 99 }));
})();

/** Schilfgruppen an der Wasserlinie [x, halbe Breite, Höhe, Halme]: Sie brechen die Kante. */
export const SCHILF: [number, number, number, number][] = [
  [272, 34, 40, 26], [470, 22, 30, 16], [700, 30, 44, 26], [1010, 44, 52, 40], [1120, 18, 30, 14], [1452, 36, 50, 32], [1700, 26, 36, 20], [1842, 40, 46, 30],
  [1972, 20, 32, 16], [2338, 38, 50, 34], [2484, 24, 34, 18], [2660, 42, 48, 36], [3064, 36, 52, 34], [3150, 20, 30, 14], [3308, 28, 42, 24], [3630, 40, 50, 34], [3790, 26, 36, 20],
];
