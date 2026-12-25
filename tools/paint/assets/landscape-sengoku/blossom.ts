// Kirschblüte, Art „laub“ in der eigenen Farbreihe „cloth“ (Blütenreihe): runde Tupfen statt Blätter, dazu dunkles Geäst.
import { fbm, klemme, zufall } from '../../core';
import type { Knoten } from '../landscape/bark';
import { pm, type Tonbild } from '../landscape/toneImage';

/** Blütenballen: Tupfen vom dunklen Kern unten zum hellen Rand oben; Normalen zeigen vom Kern weg. */
export function bluetenballen(b: Tonbild, x: number, y: number, rx: number, ry: number, tupfen: number, seed: number, hell = 0): void {
  const r = zufall(seed), n = Math.round((rx * ry * 2.6) / (tupfen * tupfen)), sd = r() * 90;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r() * 6.283, rand = 0.7 + 0.55 * fbm(Math.cos(w) * 1.7 + sd, Math.sin(w) * 1.7, 2, 5), d = Math.sqrt(r()) * rand, u = Math.cos(w) * d, v = Math.sin(w) * d;
    const ton = klemme(0.26 - v * 0.16 + t * 0.2 + (r() - 0.5) * 0.16 + hell - (d > 0.9 ? 0.03 : 0));
    b.strich(x + u * rx, y + v * ry, r() * 3, tupfen * (0.55 + r() * 0.65), tupfen * (0.42 + r() * 0.34), [ton, pm(u * 0.8 + (r() - 0.5) * 0.4), pm(v * 0.8 - 0.2)], 0.94, i, { form: r() < 0.6 ? 2 : 1, var: 0.12 });
  }
}

/** Dunkles Holz in der Blütenreihe; ihre dunkelsten Töne sind Pflaumenbraun. */
export const zweigton = (): [number, number, number] => [0.03, 0.5, 0.45];

/** Hängender oder steigender Zweig mit Blüten; `last` zieht ihn nach unten. */
export function bluetenzweig(b: Tonbild, x: number, y: number, win: number, l: number, tupfen: number, last: number, r: () => number, hell = 0): void {
  const p: Knoten[] = [], n = Math.max(5, Math.round(l / 8));
  let w = win, X = x, Y = y;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, 1.5 * (1 - i / (n + 1)) + 0.4]);
    w += (r() - 0.5) * 0.3 + (1.57 - w) * last;
    X += (Math.cos(w) * l) / n;
    Y += (Math.sin(w) * l) / n;
  }
  b.zug(p, zweigton);
  for (let i = 1; i <= n; i++) if (r() < 0.86) bluetenballen(b, p[i][0], p[i][1], tupfen * (1.2 + r() * 1.3), tupfen * (1.1 + r()), tupfen, Math.floor(r() * 9999), hell);
}
