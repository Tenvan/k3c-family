// Grasbüschel am Fuß der Stücke, damit sie im Waldboden stehen und nicht darauf.
import { hash2, hex, mix3, type Blatt } from '../../core';

const DUNKEL = hex('#26341d'), HELL = hex('#5f7a35');

/** `n` Büschel zwischen x0 und x1, je Büschel fünf bis sieben Halme bis `h` Punkte hoch. */
export function grasfuss(b: Blatt, x0: number, x1: number, n: number, h: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + hash2(i, seed)) / n) * (x1 - x0), k = 0.55 + 0.45 * hash2(i, seed + 1), halme = 5 + Math.floor(hash2(i, seed + 2) * 3);
    for (let j = 0; j < halme; j++) {
      const u = (j / (halme - 1)) * 2 - 1, l = h * k * (1 - 0.45 * Math.abs(u)) * (0.75 + 0.4 * hash2(i, j + seed)), fuss = 6 + hash2(j, i) * 4;
      b.strich([[x + u * 3.4, fuss, 1.3], [x + u * 5, fuss - l * 0.55, 1.05], [x + u * (8 + l * 0.22), fuss - l, 0.25]], mix3(DUNKEL, HELL, hash2(i * 7 + j, seed + 3)), { ao: 0.2, aoR: 1.5 });
    }
  }
}
