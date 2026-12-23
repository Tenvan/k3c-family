// Schlüsselbilder: weiche Bahnen durch Stützstellen über der Phase einer Geste.
import { klemme } from '../../core';
import type { P2 } from './chain';

export type Spur = [phase: number, wert: number][];
export type Bahn = [phase: number, x: number, y: number][];

/** Weiche Bahn: An Umkehrpunkten steht die Bewegung, sonst läuft sie durch. */
export function spur(k: Spur, p: number): number {
  const n = k.length, q = klemme(p, k[0][0], k[n - 1][0]);
  let i = 0;
  while (i < n - 2 && q > k[i + 1][0]) i++;
  const steil = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const m = (j: number) => {
    if (j <= 0 || j >= n - 1) return 0;
    const a = steil(j - 1), b = steil(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const d = k[i + 1][0] - k[i][0], t = (q - k[i][0]) / d, u = t * t, v = u * t;
  return (2 * v - 3 * u + 1) * k[i][1] + (v - 2 * u + t) * d * m(i) + (3 * u - 2 * v) * k[i + 1][1] + (v - u) * d * m(i + 1);
}
export const bahn = (k: Bahn, p: number): P2 => [spur(k.map(([q, x]) => [q, x]), p), spur(k.map(([q, , y]) => [q, y]), p)];
