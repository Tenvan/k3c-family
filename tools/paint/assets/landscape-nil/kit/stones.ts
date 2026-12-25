// Steine am Ufer der eigenen Welten, Art „ufer“ (Blau = 1): rund gewaschen oder als kantige Platte.
import { fbm, glatt, klemme, mix, rausch } from '../../../core';
import type { Stein } from '../../landscape/shoreline';
import type { Tonbild } from '../../landscape/toneImage';

/** Ton und Licht eines Steinpunkts (u, v = Lage im Stein, -1..1). */
function steinton(u: number, v: number, st: Stein, korn: number): [number, number] {
  const q = u * u + v * v, lage = (v * 1.5 + u * 0.7 + st.seed) * 1.5 + rausch(u * 2 + st.seed, v * 2, 7) * 1.1, i = Math.floor(lage), flaeche = mix(rausch(i * 3.7, st.seed, 9), rausch((i + 1) * 3.7, st.seed, 9), glatt(0.75, 1, lage - i)) - 0.5;
  const rand = glatt(0.35, 0.8, q) * glatt(-0.1, -0.6, v);
  return [klemme(0.13 - v * 0.08 + flaeche * 0.2 + (korn - 0.5) * 0.24 + 0.1 * rand, 0.02), klemme(0.12 - v * 0.2 + 0.3 * rand)];
}

export function stein(b: Tonbild, st: Stein, oben: number, art: 'rund' | 'platte' = 'rund'): void {
  const weit = Math.ceil(st.s * 1.6), eck = art === 'platte' ? 5 : 2, flach = st.flach * (art === 'platte' ? 0.8 : 1);
  for (let j = -weit; j <= weit; j++) for (let k = -weit; k <= weit; k++) {
    const w = Math.atan2(k, j), R = st.s * (0.88 + 0.26 * rausch(Math.cos(w) * 1.6 + st.seed, Math.sin(w) * 1.6, 3)), u = j / R, v = k / (R * flach), q = Math.abs(u) ** eck + Math.abs(v) ** eck;
    if (q > 1.2) continue;
    const [ton, licht] = steinton(u, v, st, fbm((st.x + j) / 5, (st.y + k) / 3.5, 3, 4));
    b.punkt(st.x + j, st.y + k - oben, [ton, licht, 1], klemme((1.06 - q ** (1 / eck)) * st.s * 0.6));
  }
}
