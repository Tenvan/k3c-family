// Kiefern der Welt Sengoku: krummer Stamm, flache Nadelwolken. Klein als Art „fern“, groß als Art „laub“ (statt der Tannen).
import { klemme, rausch, zufall, type Ebenen } from '../../core';
import type { Knoten } from '../landscape/bark';
import type { Toenung } from '../landscape/farTrees';
import { pm, Tonbild } from '../landscape/toneImage';

/** Ferne Kiefer mit dem Fuß auf (x, y): wenige waagerechte Polster, oben hell. */
export function fernkiefer(b: Tonbild, x: number, y: number, h: number, f: Toenung, seed: number): void {
  const r = zufall(seed), schief = (r() - 0.5) * h * 0.5, n = 3 + Math.floor(r() * 3), X = (t: number) => x + schief * t * t + Math.sin(t * 5 + seed) * h * 0.04;
  b.zug([[x, y, Math.max(0.7, h * 0.03)], [X(0.5), y - h * 0.5, Math.max(0.6, h * 0.022)], [X(0.95), y - h * 0.95, 0.4]], () => f(0, 0));
  for (let i = 0; i < n; i++) {
    const t = 0.42 + (0.56 * i) / (n - 1), s = i === n - 1 ? 0 : i % 2 ? 1 : -1, g = h * (0.34 - 0.15 * t) * (0.8 + r() * 0.5), cx = X(t) + s * g * 0.7, cy = y - h * t;
    for (let k = 0; k < 9 + h * 0.5; k++) {
      const u = r() * 2 - 1, v = r() * 2 - 1, tief = 1 - Math.abs(u) * 0.6;
      b.strich(cx + u * g, cy + v * g * 0.2 * tief, u * 0.25, Math.max(1.2, g * 0.24), Math.max(0.7, g * 0.075), f(klemme(0.14 - v * 0.16 + r() * 0.12), u * 0.5), 0.95, k, { form: 1, var: 0.2 });
    }
  }
}

/** Nadelpolster: unten dunkle, oben helle Nadelbüschel, die nach oben fächern. */
function polster(b: Tonbild, x: number, y: number, g: number, hoch: number, nadel: number, r: () => number): void {
  const n = Math.round((g * hoch) / (nadel * 1.05)), reihe = Array.from({ length: n }, () => { const w = r() * 6.283, q = Math.sqrt(r()); return [Math.cos(w) * q, Math.sin(w) * q]; }).sort((p, q) => q[1] - p[1]);
  for (const [i, [u, v]] of reihe.entries()) {
    const oben = klemme(0.5 - v * 0.5), px = x + u * g, py = y + v * hoch * (1 - u * u * 0.45);
    for (let k = 0; k < 5; k++) {
      const w = -1.57 + (k - 2) * 0.42 + u * 0.5 + (r() - 0.5) * 0.3, l = nadel * (0.7 + r() * 0.5);
      b.strich(px + Math.cos(w) * l * 0.6, py + Math.sin(w) * l * 0.6, w, l, 0.75 + nadel * 0.05, [klemme(0.04 + oben * 0.2 + r() * 0.08), pm(u * 0.6 + Math.cos(w) * 0.3), pm(0.35 - oben * 1.1)], 0.95, i * 5 + k, { form: 1, var: 0.2 });
    }
  }
}

/** Höhe über alles, Versatz der Spitze, Zahl der Astpolster. */
export interface Kiefer { h: number; neig: number; polster: number; seed: number }

/** Große Kiefer in der Farbreihe des Laubs; Höhe über alles wie die Tanne des Waldes. */
export function kiefer(q: Kiefer): Ebenen {
  const weit = Math.ceil(q.h * 0.42 + Math.abs(q.neig)) + 26, b = new Tonbild(weit * 2, q.h + 40), r = zufall(q.seed), fx = weit, fy = b.h - 16, stamm = q.h * 0.92, nadel = 5 + q.h * 0.011;
  const X = (t: number) => fx + q.neig * t ** 1.3 + Math.sin(t * 6.2 + q.seed) * q.h * 0.035 * Math.min(1, t * 3), p: Knoten[] = Array.from({ length: 13 }, (_v, i) => [X(i / 12), fy + 3 - (stamm * i) / 12, q.h * 0.027 * (1 - (i / 12) * 0.72) + 1 + q.h * 0.02 * Math.exp(-i * 1.4)]);
  const lagen = Array.from({ length: q.polster }, (_v, i) => {
    const t = 0.36 + (0.62 * i) / (q.polster - 1), s = i === q.polster - 1 ? 0 : i % 2 ? 1 : -1, l = q.h * (0.3 - 0.2 * t) * (0.8 + 0.45 * rausch(i * 2.7, 1, q.seed));
    return { t, x: X(t) + s * l, y: fy + 3 - stamm * t - q.h * 0.015 * (1 + r()), g: q.h * (0.23 - 0.115 * t) * (0.85 + r() * 0.3) };
  });
  for (const k of lagen) b.zug([[X(k.t - 0.05), fy + 3 - stamm * (k.t - 0.05), q.h * 0.011 + 0.8], [(X(k.t) + k.x) / 2, k.y + q.h * 0.012, q.h * 0.008 + 0.7], [k.x, k.y, 0.8]], () => [0.05, 0.5, 0.45]);
  b.zug(p, () => [0.055, 0.5, 0.5]);
  for (let i = 0; i < q.h * 0.9; i++) {
    const t = r() * 0.92, j = Math.min(11, Math.floor(t * 12)), v = r() * 2 - 1, d = p[j][2];
    b.strich(X(t) + v * d * 0.8, fy + 3 - stamm * t, 1.57 + v * 0.3, 2.5 + d * 0.5, 0.8 + d * 0.13, [klemme(0.07 + r() * 0.1), pm(v * 0.8), 0.5], 0.75, i, { sperre: true });
  }
  for (const k of lagen) polster(b, k.x, k.y, k.g, k.g * 0.26 + nadel * 0.5, nadel, r);
  return { farbe: b.ebene(), fx, fy };
}
