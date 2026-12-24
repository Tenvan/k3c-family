// Kachelbares Wirbelrauschen für die Feuerströmung: quellenfreie Störgeschwindigkeit und Flecken fürs Abkühlen.
import { hash2, klemme, mix } from '../../core';

/** Kantenlänge der Kachel; Zweierpotenz, damit `& MASKE` umläuft. */
export const KACHEL = 256;
export const MASKE = KACHEL - 1;

export interface Wirbelkachel { u: Float32Array; v: Float32Array; fleck: Float32Array }

const weg = (t: number) => t * t * (3 - 2 * t);

/** Wertrauschen mit `zellen` Zellen je Kachel, läuft an allen Rändern um. */
function zelle(x: number, y: number, zellen: number, seed: number): number {
  const X = (x / KACHEL) * zellen, Y = (y / KACHEL) * zellen, xi = Math.floor(X), yi = Math.floor(Y), fx = weg(X - xi), fy = weg(Y - yi);
  const q = (i: number, j: number) => hash2((xi + i) % zellen, (yi + j) % zellen, seed);
  return mix(mix(q(0, 0), q(1, 0), fx), mix(q(0, 1), q(1, 1), fx), fy);
}

function baue(): Wirbelkachel {
  const n = KACHEL * KACHEL, hoehe = new Float32Array(n), k: Wirbelkachel = { u: new Float32Array(n), v: new Float32Array(n), fleck: new Float32Array(n) };
  for (let y = 0; y < KACHEL; y++) for (let x = 0; x < KACHEL; x++) {
    const h = (zelle(x, y, 8, 1) - 0.5) + 0.5 * (zelle(x, y, 16, 2) - 0.5) + 0.25 * (zelle(x, y, 32, 3) - 0.5);
    hoehe[y * KACHEL + x] = h;
    k.fleck[y * KACHEL + x] = klemme(0.5 + h * 0.95);
  }
  // Die Drehung des Höhenfelds ist von selbst quellenfrei: Die Störung wirbelt, statt zu pumpen
  const lies = (x: number, y: number) => hoehe[(y & MASKE) * KACHEL + (x & MASKE)];
  for (let y = 0; y < KACHEL; y++) for (let x = 0; x < KACHEL; x++) {
    k.u[y * KACHEL + x] = (lies(x, y + 1) - lies(x, y - 1)) * 8;
    k.v[y * KACHEL + x] = -(lies(x + 1, y) - lies(x - 1, y)) * 8;
  }
  return k;
}

let kachel: Wirbelkachel | undefined;
/** Einmal gerechnet, erst wenn wirklich Feuer gemalt wird. */
export const wirbelkachel = (): Wirbelkachel => (kachel ??= baue());
