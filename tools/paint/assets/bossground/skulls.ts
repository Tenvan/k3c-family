// Schädel und Knochen für die Plätze der Endbosse: Hirsch, Stier, Mensch und lose Knochen, in jeder Größe und Neigung.
// Der Ordner hat keine eigene Liste, die Gruppen bossground-<ebene> holen sich die Teile hier.
import { fbm, glied, hash2, hex, klemme, kurve, mix3, type Blatt, type Gl, type Pt, type RGB } from '../../core';
import { lage } from '../things/common';

export const KNOCHEN = hex('#cfc3a4'), KNOCHEN_D = hex('#7a6a50'), KNOCHEN_H = hex('#f0e8d0'), HOEHLE = hex('#1a1210');

/** Verwitterter Knochen mit dunklen Flecken. */
export const knochen = (seed: number, moos = 0) => (x: number, y: number): RGB => {
  const n = fbm(x / 7 + seed, y / 9, 3, seed) - 0.5, c = mix3(KNOCHEN, n > 0 ? KNOCHEN_H : KNOCHEN_D, klemme(Math.abs(n) * 2.3));
  return moos ? mix3(c, hex('#5f6b35'), moos * klemme((fbm(x / 9, y / 8, 2, seed + 3) - 0.5) * 5)) : c;
};

/** Lage eines Schädels: Mitte der Stirn, Größe, Neigung. */
export interface Schaedel { x: number; y: number; s: number; w?: number; seed?: number; moos?: number }

const maler = (b: Blatt, q: Schaedel) => {
  const l = lage(q.x, q.y, q.w ?? 0, q.s), f = knochen(q.seed ?? 3, q.moos ?? 0), s = q.s;
  return {
    bein: (p: Pt[], o = {}) => b.form(kurve(l.pt(p)), { f, rund: 7 * s, ao: 0.5, aoR: 5 * s, ...o }),
    loch: (p: Pt[]) => b.form(kurve(l.pt(p)), { f: HOEHLE, rund: 3 * s, flach: -0.8, lk: 0.25, ao: 0.35, aoR: 2 * s }),
    glied: (p: Gl[], c: RGB | ((x: number, y: number) => RGB) = f) => b.form(glied(l.gl(p)), { f: c, rund: Math.max(1.4, p[0][2] * s * 0.8), ao: 0.45, aoR: 3 * s }),
    riss: (p: Gl[]) => b.strich(l.gl(p), KNOCHEN_D, { nur: true, a: 0.8 }),
  };
};

/** Hirschschädel von vorn; `geweih` 0..1.5 streckt die Stangen. */
export function hirsch(b: Blatt, q: Schaedel, geweih = 1): void {
  const m = maler(b, q), horn = (x: number, y: number) => mix3(hex('#8a6a45'), hex('#c9ab78'), klemme(fbm(x / 5, y / 14, 2, 4) * 1.6 - 0.3)), g = geweih;
  for (const v of g > 0 ? [-1, 1] : []) {
    m.glied([[v * 9, -12, 3.6], [v * 26 * g, -30, 3.4], [v * 46 * g, -46, 3], [v * 50 * g, -78 * g, 2.2], [v * 40 * g, -98 * g, 0.6]], horn);
    m.glied([[v * 28 * g, -31, 2.8], [v * 28 * g, -56 * g, 2], [v * 20 * g, -74 * g, 0.5]], horn);
    m.glied([[v * 46 * g, -46, 2.6], [v * 66 * g, -54 * g, 2], [v * 76 * g, -72 * g, 0.5]], horn);
    m.glied([[v * 16, -20, 2.4], [v * 13, -34, 1.6], [v * 6, -44, 0.5]], horn);
  }
  m.bein([[0, -18], [13, -15], [21, -4], [15, 9], [10, 26], [8, 42], [0, 46], [-8, 42], [-10, 26], [-15, 9], [-21, -4], [-13, -15]]);
  for (const v of [-1, 1]) {
    m.loch([[v * 7, -3], [v * 14, -7], [v * 18, 0], [v * 11, 6]]);
    m.loch([[v * 1.5, 27], [v * 4.6, 30], [v * 4, 39], [v * 1.4, 37]]);
  }
  m.riss([[0, -16, 0.5], [2, -6, 0.6], [-1, 6, 0.4]]);
}

/** Stierschädel mit langen Hörnern. */
export function stier(b: Blatt, q: Schaedel): void {
  const m = maler(b, q), horn = (x: number, y: number) => mix3(hex('#4d4136'), hex('#b8a27c'), klemme(fbm(x / 8, y / 8, 2, 6) * 1.7 - 0.35));
  for (const v of [-1, 1]) m.glied([[v * 14, -10, 5.4], [v * 34, -14, 5], [v * 54, -26, 3.6], [v * 60, -48, 0.8]], horn);
  m.bein([[0, -20], [18, -17], [22, -4], [14, 10], [11, 28], [13, 38], [0, 43], [-13, 38], [-11, 28], [-14, 10], [-22, -4], [-18, -17]]);
  for (const v of [-1, 1]) {
    m.loch([[v * 9, -4], [v * 17, -6], [v * 18, 3], [v * 11, 5]]);
    m.loch([[v * 2, 30], [v * 7, 31], [v * 6, 37], [v * 2, 36]]);
  }
}

/** Menschen- oder Goblinschädel, leicht zur Seite gedreht. */
export function kopf(b: Blatt, q: Schaedel, hauer = false): void {
  const m = maler(b, q);
  m.bein([[-9, 13], [-8, 25], [0, 28], [9, 25], [10, 13]], { lk: 0.8 });
  m.bein([[0, -20], [13, -16], [18, -3], [14, 9], [8, 13], [7, 18], [-7, 18], [-8, 13], [-15, 9], [-18, -3], [-13, -16]]);
  for (const v of [-1, 1]) m.loch([[v * 4, -1], [v * 9, -5], [v * 14, 0], [v * 10, 7], [v * 5, 6]]);
  m.loch([[0, 6], [3, 12], [-3, 12]]);
  for (let i = -3; i <= 3; i++) m.riss([[i * 2, 17, 0.45], [i * 2, 21, 0.45]]);
  if (hauer) for (const v of [-1, 1]) m.glied([[v * 7, 22, 2.2], [v * 11, 14, 1.8], [v * 11, 5, 0.4]]);
}

/** Langer Knochen von A nach B mit Gelenkköpfen. */
export function roehre(b: Blatt, [x0, y0]: [number, number], [x1, y1]: [number, number], d: number, seed: number, moos = 0): void {
  const f = knochen(seed, moos), w = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(w) * d * 0.7, ny = Math.cos(w) * d * 0.7;
  b.form(glied([[x0, y0, d], [(x0 + x1) / 2, (y0 + y1) / 2, d * 0.72], [x1, y1, d]]), { f, rund: d * 0.8, ao: 0.5, aoR: d, win: w });
  for (const [x, y] of [[x0, y0], [x1, y1]]) for (const v of [-1, 1]) b.form(kurve([[x + nx * v - d, y + ny * v], [x + nx * v, y + ny * v - d], [x + nx * v + d, y + ny * v], [x + nx * v, y + ny * v + d]]), { f, rund: d * 0.8, ao: 0.2, aoR: 1.5 });
}

/** Rippe: Bogen vom Boden, `l` Höhe, `v` Richtung der Spitze (−1 links, 1 rechts). */
export function rippe(b: Blatt, x: number, y: number, l: number, v: number, d: number, seed: number, moos = 0): void {
  const k = 0.9 + hash2(seed, 2) * 0.25;
  b.form(glied([[x, y, d], [x - v * l * 0.2, y - l * 0.45 * k, d * 0.95], [x + v * l * 0.05, y - l * 0.85 * k, d * 0.7], [x + v * l * 0.42, y - l * k, d * 0.15]]), { f: knochen(seed, moos), rund: d * 0.8, ao: 0.5, aoR: d * 1.2 });
}
