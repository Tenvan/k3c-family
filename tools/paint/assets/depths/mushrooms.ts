// Höhlenbusch: honiggelbe Pilze mit leuchtenden Lamellen zwischen Farnwedeln. Warm, damit niemand sie mit den türkisen Leuchtpilzen am Boden verwechselt.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, lage, MOOS, still, stueck } from '../things/common';
import { brocken } from '../things/rock';
import { gestein, Glut } from './common';

const HUT = hex('#c98a3c'), HUT_D = hex('#7c4720'), HUT_H = hex('#f6cf86'), STIEL = hex('#d9c9a4'), STIEL_D = hex('#8b765a'), LAMELLE = hex('#ffce74'), FARN = hex('#7d9a52'), FARN_D = hex('#3d5a38');

/** Pilz: Fuß (x, y), Höhe, halbe Hutbreite, Neigung. */
type Pilz = readonly [x: number, y: number, h: number, r: number, w: number, seed: number];
const PILZE: Pilz[] = [[-30, 0, 34, 14, -0.24, 1], [32, 0, 38, 15, 0.22, 2], [-12, 1, 54, 20, -0.08, 3], [15, 2, 46, 17, 0.12, 4], [-22, 3, 20, 9, -0.3, 5], [2, 4, 26, 12, 0.04, 6], [27, 4, 18, 8, 0.3, 7], [-41, 4, 13, 6, -0.3, 8], [43, 4, 14, 6.5, 0.3, 9]];

function pilz(b: Blatt, [x, y, h, r, w, seed]: Pilz): void {
  const l = lage(x, y, w), d = r * 0.2;
  b.form(glied(l.gl([[0, 0, d * 1.35], [r * 0.12, -h * 0.4, d], [0, -h * 0.8, d * 0.86]])), { f: (u, v) => mix3(STIEL, STIEL_D, klemme(0.9 * fbm(u / 1.3, v / 9, 2, seed) + (v - y + h * 0.3) / h)), rund: d, ao: 0.5, aoR: 3, win: w + 1.57 });
  // Unterseite mit Lamellen, darüber die Kappe
  b.form(kurve(l.pt([[-r, -h * 0.8, 1], [-r * 0.4, -h * 0.8 + r * 0.2], [r * 0.4, -h * 0.8 + r * 0.2], [r, -h * 0.8, 1], [0, -h * 0.8 - r * 0.24]])), { f: (u) => mix3(LAMELLE, HUT_D, klemme(0.5 * Math.abs(Math.sin(((u - x) / r) * 19)))), rund: 2, ao: 0.55, aoR: r * 0.3, flach: 0.4 });
  b.form(kurve(l.pt([[-r * 1.06, -h * 0.79, 1], [-r * 0.86, -h * 0.8 - r * 0.46], [-r * 0.1, -h * 0.8 - r * 0.84], [r * 0.74, -h * 0.8 - r * 0.52], [r * 1.06, -h * 0.79, 1], [r * 0.4, -h * 0.8 - r * 0.02], [-r * 0.4, -h * 0.8 - r * 0.02]])), {
    f: (u, v) => { const n = fbm(u / 5 + seed, v / 4, 3, seed) - 0.5, t = klemme((-h * 0.8 - (v - y)) / (r * 0.85)); return mix3(mix3(HUT_D, HUT, klemme(t * 2.2 + n)), HUT_H, klemme((t - 0.55) * 1.4 + n * 0.8)); }, rund: r * 0.42, ao: 0, glanz: 0.45, win: w });
  for (let i = 0; i < 5; i++) { const u = (hash2(i, seed) - 0.5) * 1.3, s = r * (0.05 + 0.06 * hash2(i, seed + 1)); b.strich(l.gl([[u * r - s, -h * 0.8 - r * (0.5 - 0.3 * Math.abs(u)), s * 0.7], [u * r + s, -h * 0.8 - r * (0.52 - 0.3 * Math.abs(u)), s]]), HUT_H, { nur: true, a: 0.75 }); }
}

/** Farnwedel aus einer Rippe mit paarigen Fiedern. */
function wedel(b: Blatt, x: number, y: number, l: number, w: number, seed: number): void {
  const p = (t: number): [number, number] => [x + Math.sin(w) * l * t + Math.sign(w) * l * 0.34 * t * t, y - Math.cos(w) * l * t + l * 0.3 * t * t * Math.abs(w)];
  for (let i = 2; i < 11; i++) for (const s of [-1, 1]) {
    const t = i / 11, [a, c] = p(t), [d, e] = p(t + 0.05), q = Math.atan2(e - c, d - a) + s * 1.05, f = l * 0.2 * (1 - t * 0.75);
    b.form(glied([[a, c, 0.8], [a + Math.cos(q) * f * 0.5, c + Math.sin(q) * f * 0.5, 1.5 * (1.1 - t)], [a + Math.cos(q) * f, c + Math.sin(q) * f, 0.2]] as Gl[], 5), { f: mix3(FARN_D, FARN, 0.3 + 0.7 * hash2(i, seed + s)), rund: 1.4, ao: 0.3, aoR: 1.4, win: q });
  }
  b.strich([[...p(0), 0.9], [...p(0.5), 0.7], [...p(1), 0.2]] as Gl[], mix3(FARN, MOOS, 0.5));
}

function busch(): Ebenen {
  const b = new Blatt(118, 82, 5, -59, -72);
  for (const [x, l, w, s] of [[-32, 56, -0.6, 1], [32, 58, 0.62, 2], [-16, 64, -0.34, 3], [24, 62, 0.3, 4], [4, 66, 0.05, 5]]) wedel(b, x, 2, l, w, s);
  for (const [x, w, h, s] of [[-34, 26, 11, 311], [33, 28, 12, 312], [0, 40, 12, 313]]) brocken(b, { x, y: 4, b: w, h, n: 12, seed: s, f: gestein(s) });
  for (const p of PILZE) pilz(b, p);
  for (const [x, l, w, s] of [[-46, 20, -0.9, 6], [48, 20, 0.9, 7]]) wedel(b, x, 5, l, w, s);
  const e = fertig(b), g = new Glut(e);
  for (const [x, y, h, r, w] of PILZE) {
    const [u, v] = lage(x, y, w).p(0, -h * 0.8 + r * 0.1);
    g.zug([[u - r * 0.75, v, 0.5], [u, v + r * 0.05, r * 0.11], [u + r * 0.75, v, 0.5]], (_t, rand) => [LAMELLE, 0.5 * (1 - 0.5 * rand)]).schein(u, v + r * 0.25, r * 1.1, LAMELLE, 0.2, 1.8, 0.7);
  }
  return e;
}

export const hoehlenbusch: Stueck = stueck('objekte/hoehlenbusch', { idle: still(busch) });
