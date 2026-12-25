// Bambus: Halme mit Knoten (Art „stamm“, Blau = 1: Farbreihe „moss“ ist hier das Bambusgrün) und schmales, hängendes Laub (Art „laub“).
import { fbm, klemme, zufall } from '../../core';
import type { Knoten } from '../landscape/bark';
import { pm, type Tonbild } from '../landscape/toneImage';

/** Halm: Höhe, halbe Dicke, Versatz der Spitze. */
export interface Halm { h: number; dick: number; neig: number; seed: number }

export const halmlage = (q: Halm, t: number): [number, number] => [q.neig * t ** 1.8, -q.h * t];

/** Ein Halm ab dem Fuß (x, y). `laub` malt ihn in der Farbreihe des Laubs. */
export function halm(b: Tonbild, x: number, y: number, q: Halm, laub = false): void {
  const glieder = Math.max(4, Math.round(q.h / (q.dick * 5 + 16))), lang = q.h / glieder;
  for (let j = 0; j < q.h; j++) {
    const t = j / q.h, [m] = halmlage(q, t), u = (j % lang) / lang, d = q.dick * (1 - 0.35 * t) * (1 + 0.16 * Math.exp(-(((u * lang) / 1.6) ** 2)) - 0.05 * Math.sin(u * 3.14)), nr = Math.floor(j / lang);
    const knoten = u * lang < 1.2 ? -0.2 : u * lang < 3.4 ? 0.22 : u * lang > lang - 2.4 ? -0.1 : 0;
    for (let k = -Math.ceil(d); k <= d + 1; k++) {
      const v = (k + 0.5) / d, a = klemme((1 - Math.abs(v)) * d + 0.5), ton = klemme(0.36 + knoten + (fbm((x + k) / 2, (y - j) / 34, 2, q.seed + nr) - 0.5) * 0.22 + (fbm(nr * 3.1, 2, 2, q.seed) - 0.5) * 0.16 - Math.abs(v) ** 3 * 0.14 + Math.exp(-(((v + 0.35) / 0.2) ** 2)) * 0.1);
      if (a > 0) b.punkt(x + m + k, y - j, laub ? [ton * 0.42, pm(v * 0.8), 0.5] : [ton, pm(v * 0.95), 1], a);
    }
  }
}

/** Büschel schmaler, spitzer Blätter, die von einem Zweig hängen. */
export function bambuslaub(b: Tonbild, x: number, y: number, win: number, l: number, blatt: number, hell: number, r: () => number): void {
  const n = Math.max(4, Math.round(l / (blatt * 0.6))), p: Knoten[] = [];
  let X = x, Y = y, w = win;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, 0.9 * (1 - i / (n + 1)) + 0.3]);
    w += (1.57 - w) * 0.09 + (r() - 0.5) * 0.12;
    X += (Math.cos(w) * l) / n;
    Y += (Math.sin(w) * l) / n;
  }
  b.zug(p, () => [0.08, 0.5, 0.5]);
  for (let i = 1; i <= n; i++) for (let k = 0; k < 3; k++) {
    const s = k - 1, v = w * 0.35 + 1.57 * 0.65 + s * (0.55 + r() * 0.35) + (r() - 0.5) * 0.3, lang = blatt * (0.8 + r() * 0.7), oben = Math.cos(v - 1.57);
    b.strich(p[i][0] + Math.cos(v) * lang * 0.9, p[i][1] + Math.sin(v) * lang * 0.9, v, lang, blatt * 0.17 + 0.3, [klemme(0.08 + r() * 0.2 + hell), pm(Math.cos(v) * 0.9), pm(-0.2 - 0.5 * (1 - oben))], 0.95, i * 3 + k, { form: 1, var: 0.18 });
  }
}

/** Laubwolke eines Bambus: viele Zweige aus einem Kern, hinten dunkel, vorn hell. */
export function bambuswolke(b: Tonbild, x: number, y: number, g: number, blatt: number, seed: number, hell = 0, dicht = 1): void {
  const r = zufall(seed), n = Math.round(((g * g) / (blatt * 20)) * dicht);
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r() * 6.283, q = Math.sqrt(r()) * 0.75, s = Math.cos(w) * q;
    bambuslaub(b, x + s * g, y + Math.sin(w) * q * g * 0.62, s > 0 ? -0.3 + r() * 0.5 : 3.44 - r() * 0.5, g * (0.36 + r() * 0.3), blatt, hell - 0.07 + t * 0.13, r);
  }
}
