// Kalkstein der Höhle: Farbe mit Sinterstreifen und Moos, dazu Zapfen und Säulen, wie Tropfwasser sie baut.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix, mix3, rausch, type Gl, type Pt, type RGB } from '../../core';
import { kluft } from '../bossground/cracks';
import type { Bau } from '../shared/build/sheet';
import type { Farbe } from '../things/common';

const KALK = hex('#8b9088'), KALK_D = hex('#454d4e'), KALK_H = hex('#c3c7b8'), MOOS = hex('#5f7437'), MOOS_H = hex('#8a9c4c'), NASS = hex('#39464a');

/** Kalk mit senkrechten Sinterbahnen; `moos` 0..1. */
export const kalk = (seed: number, moos = 0.6): Farbe => (x, y) => {
  const bahn = fbm(x / 5 + seed, y / 70, 3, seed) - 0.5, fleck = fbm(x / 24, y / 20, 3, seed + 3) - 0.5, n = bahn * 0.9 + fleck, c = mix3(KALK, n > 0 ? KALK_H : KALK_D, klemme(Math.abs(n) * 1.35));
  const nass = mix3(c, NASS, 0.5 * glatt(0.56, 0.72, fbm(x / 9 + seed, y / 120, 2, seed + 7))), m = moos * glatt(0.52, 0.7, fbm(x / 13, y / 15, 4, seed + 9)) * (0.55 + 0.75 * fbm(x / 4, y / 5, 2, seed + 2));
  return mix3(nass, mix3(MOOS, MOOS_H, fbm(x / 3, y / 5, 2, seed)), m * 0.9);
};
/** Frischer Bruch: hell, kantig, ohne Moos. */
export const bruch = (seed: number): Farbe => (x, y) => mix3(hex('#a9aca0'), hex('#63696a'), klemme(fbm(x / 8 + seed, y / 5, 3, seed) * 1.7 - 0.4));

/** Tropfstein: Fuß (x, y), Länge, halbe Breite am Fuß; `auf` = steht (sonst hängt er), `neig` verschiebt die Spitze. */
export interface Zapfen { x: number; y: number; l: number; b: number; auf: boolean; neig?: number; seed: number; moos?: number; lk?: number }
export function zapfen(b: Bau, q: Zapfen): void {
  const v = q.auf ? -1 : 1, n = 7, p: Gl[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, wulst = 1 + 0.22 * Math.sin(t * 17 + q.seed) * (1 - t);
    p.push([q.x + (q.neig ?? 0) * t * t + (hash2(i, q.seed) - 0.5) * q.b * 0.12, q.y + v * q.l * t, Math.max(0.6, q.b * (1 - t) ** (q.auf ? 0.85 : 1.15) * wulst)]);
  }
  b.form(glied(p, 6), { f: kalk(q.seed, q.moos ?? 0.45), rund: q.b * 0.75, ao: 0.6, aoR: Math.min(14, q.b * 0.7), lk: q.lk ?? 1, glanz: 0.25, win: 1.57 });
  const form = b.letzte;
  for (let i = 1; i < 5; i++) {
    const t = i / 6 + hash2(i, q.seed + 4) * 0.08, w = q.b * (1 - t) * 0.9, y = q.y + v * q.l * t, x = q.x + (q.neig ?? 0) * t * t;
    b.wulst(glied([[x - w, y - 2, q.b * 0.05], [x, y + 2, q.b * 0.09], [x + w, y - 2, q.b * 0.05]]), 0.7, q.b * 0.11, 0.08);
  }
  b.letzte = form;
}

/** Säulenstumpf: x, Fuß y, Höhe, halbe Breite; oben schräg abgebrochen mit hellem Bruch. */
export function stumpf(b: Bau, x: number, y: number, h: number, w: number, seed: number, neig = 0): void {
  const n = 12, halb = (t: number) => w * (1 + 0.5 * (1 - t) ** 5 + 0.1 * Math.sin(t * 9 + seed)), mit = (t: number) => x + neig * t, rand = (s: number, i: number): Pt => {
    const t = i / n;
    return [mit(t) + s * halb(t) + (rausch(t * 14, seed + s, seed) - 0.5) * w * 0.22, y - h * t];
  };
  const zacken: Pt[] = Array.from({ length: 11 }, (_v, i): Pt => [mit(1) + klemme(mix(-1, 1, i / 10) + (hash2(i, seed + 6) - 0.5) * 0.15, -1, 1) * halb(1) * 0.98, y - h - w * (1.5 * hash2(i, seed) ** 1.8 + 0.9 * Math.sin((i / 10) * 2.6)), 1]);
  const links = Array.from({ length: n }, (_v, i) => rand(-1, i)), rechts = Array.from({ length: n }, (_v, i) => rand(1, n - 1 - i));
  b.form(kurve(zacken.map(([X, Y]): Pt => [X + 3, Y - 7, 1]).concat([[mit(1) + halb(1) * 0.9, y - h + 8, 1], [mit(1) - halb(1) * 0.9, y - h + 8, 1]]), true, 3), { f: bruch(seed), rund: 5, ao: 0, lk: 0.8 });
  b.grund(kurve([...links, ...zacken, ...rechts], true, 4), { f: kalk(seed, 0.7), rund: w * 0.4, ao: 0.6, aoR: 14, win: 1.57 }).zylinder(() => x + neig * 0.5, () => w * 1.08, 0.86);
  const form = b.letzte;
  for (let i = 0; i < 13; i++) {
    const u = -0.92 + i * 0.153, tal = i % 2 === 1, k = tal ? -1.1 : 0.95;
    b.wulst(glied([[x + u * w * 1.35, y, w * 0.06], [mit(0.5) + (u + (hash2(i, seed) - 0.5) * 0.12) * w, y - h * 0.5, w * 0.05], [mit(0.97) + u * w, y - h * 0.97, w * 0.035]]), k, w * 0.075, tal ? -0.24 : 0.1);
  }
  for (let i = 0; i < 4; i++) {
    const t = 0.2 + i * 0.19, Y = y - h * t;
    b.wulst(glied([[mit(t) - halb(t), Y - 6, 2], [mit(t), Y + 7, 3.4], [mit(t) + halb(t), Y - 4, 2]]), 0.9, 4, 0.1);
  }
  kluft(b, { x: mit(1) - w * 0.3, y: y - h * 1.02, w: 1.75, l: h * 0.55, d: w * 0.075, seed, ast: 3 });
  kluft(b, { x: mit(0.6) + w * 0.9, y: y - h * 0.62, w: 2.5, l: h * 0.3, d: w * 0.06, seed: seed + 5 });
  b.letzte = form;
}

/** Ranken und Moosbärte, die von einer Kante hängen. */
export function bart(b: Bau, x: number, y: number, breit: number, l: number, n: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const u = hash2(i, seed) - 0.5, X = x + u * breit, Y = y + Math.abs(u) * l * 0.5 + hash2(i, seed + 5) * 9, L = l * (0.35 + 0.8 * hash2(i, seed + 1)), f: RGB = mix3(hex('#3a4a26'), i % 4 ? MOOS : MOOS_H, hash2(i, seed + 2));
    b.strich([[X, Y, 1.9], [X + 2 * u, Y + L * 0.5, 1.4], [X + 5 * u - 1, Y + L, 0.25]], f, { ao: 0.3, aoR: 2 });
  }
}
