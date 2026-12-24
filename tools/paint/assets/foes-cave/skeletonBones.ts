// Knochen des Skeletts: Röhren mit dicken Enden, Gelenke, Hand und Fuß. Verwittert, mit Rissen und Moosflecken.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import type { Farbe } from '../foes/tones';

export const BLEICH = hex('#d9cda8');
export const GRAU = hex('#8d8468');
export const TIEF = hex('#4a4334');
export const HOHL = hex('#0d0a10');
const MOOS = hex('#6b7a3e');
const RISS = hex('#3a3226');
const KANTE = hex('#fff6dc');

/** Alter Knochen: bleich, zur Mitte der Flecken grau, hier und da grünlich. Das Muster hängt am Punkt o. */
export const gebein = ([ox, oy]: P2, s = 30, hell: RGB = BLEICH): Farbe => (x, y) => {
  const n = fbm((x - ox) / s + 30, (y - oy) / (s * 1.4) + 30, 3, 6), m = fbm((x - ox) / (s * 1.6) + 70, (y - oy) / (s * 1.6) + 70, 2, 8);
  return mix3(mix3(hell, GRAU, klemme(n * 2 - 0.72)), MOOS, klemme(m * 3 - 1.9) * 0.55);
};

/** `kante` = Stärke der hellen Kante an der Vorderseite (unten am Bein). */
export interface Stab { w: number; lk: number; seed: number; a?: number; e?: number; kante?: number }
/** Röhrenknochen von p nach q: schlanker Schaft, Gelenkköpfe an beiden Enden (`a`, `e` = Dicke der Köpfe). */
export function stab(b: Fellblatt, p: P2, q: P2, o: Stab): void {
  const { w, lk } = o, a = o.a ?? 1.5, e = o.e ?? 1.5, win = strecke(p, q), f = gebein(p, 34), an = (t: number, v = 0) => neben(p, q, t, v * w), r = zufall(o.seed);
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), kopf = klemme((w * 1.3) / l, 0.06, 0.3);
  b.feinform(glied([[...an(0), w * a], [...an(kopf, 0.1), w * mix(1, a, 0.35)], [...an(0.32, 0.12), w * 0.78], [...an(0.62, -0.05), w * 0.74], [...an(1 - kopf, 0.08), w * mix(1, e, 0.35)], [...an(1), w * e]], 7), { f, rund: w * 0.95, lk, ao: 0.5, aoR: 9, win, glanz: 0.12 }, 0.55);
  if (o.kante) b.strich([[...an(kopf, -0.5), w * 0.16], [...an(0.5, -0.42), w * 0.3], [...an(1 - kopf, -0.5), w * 0.16]], KANTE, { lk: Math.min(1, lk * 1.25), a: o.kante, glanz: 0.35 });
  // Rille zwischen den beiden Gelenkrollen, feine Längsrisse im Schaft
  for (const [t, u] of [[0, -0.05], [1, 1.05]]) b.strich([[...an(t, 0.05), w * 0.3], [...an(mix(t, u, -1.4), 0.05), w * 0.1]], TIEF, { lk, a: 0.6, schnitt: true });
  for (let i = 0; i < 2; i++) {
    const t = 0.22 + r() * 0.4, v = (r() - 0.5) * 0.7;
    b.strich([[...an(t, v), 1], [...an(t + 0.1, v + 0.15), 2.8], [...an(t + 0.22, v - 0.1), 0.8]], RISS, { lk, a: 0.75 });
  }
}

/** Fuß aus Mittelfußknochen und Zehen; er rollt über den Ballen ab. */
function fuss(b: Fellblatt, l: Bein, lk: number): void {
  const d = l.dreh, A = kreuz(l.knoechel, d), Z = kreuz(A(74, 26), d > 0 ? Math.max(0, d - 36) : d), f = gebein(l.knoechel, 24);
  for (const [zy, s] of [[-3, 0.85], [3, 1], [8, 0.92]]) {
    b.feinform(glied(G([[-8, zy - 2, 11], [18 * s, zy + 1, 7], [32 * s, zy + 2, 10], [54 * s, zy + 5, 4.5]], Z)), { f, rund: 8, lk: lk * 0.95, ao: 0.4, aoR: 5, win: 0.1 });
  }
  for (const [y, s] of [[8, 0.86], [17, 1], [25, 0.95]]) b.feinform(glied(G([[-4, y - 14, 13], [36, y - 2, 8], [74 * s, y + 4, 12]], A)), { f, rund: 9, lk, ao: 0.4, aoR: 6, win: 0.3 });
  b.feinform(kurve(F([[-30, -8], [-8, -22], [16, -16], [22, 8], [4, 24], [-22, 40], [-38, 32], [-38, 10]], A)), { f, rund: 13, lk, ao: 0.4, aoR: 7, win: 1 });
}

/** Bein: Oberschenkel, Kniescheibe, Schien- und Wadenbein, Fuß. */
export function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l;
  fuss(b, l, lk);
  stab(b, neben(k, a, 0.04, 13), neben(k, a, 0.97, 10), { w: 10, lk: lk * 0.8, seed: seed + 1, a: 1.45, e: 1.5 });
  stab(b, neben(k, a, 0.02, -4), neben(k, a, 0.98, -3), { w: 19.5, lk, seed: seed + 2, a: 1.5, e: 1.25, kante: 0.8 });
  stab(b, h, k, { w: 21, lk, seed: seed + 3, a: 1.45, e: 1.5, kante: 0.6 });
  const K = kreuz(k, (strecke(h, a) * 180) / Math.PI - 90);
  b.feinform(kurve(F([[2, -20], [22, -16], [29, 2], [18, 18], [0, 16], [-6, -2]], K)), { f: gebein(k, 20), rund: 11, lk, ao: 0.6, aoR: 8 });
}

/** Knochenhand: `greift` schließt sie um einen Griff, sonst hängt sie als Klaue. */
export function hand(b: Fellblatt, h: P2, w: number, lk: number, greift: boolean): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = gebein(h, 20);
  b.feinform(kurve(F([[-24, -16], [0, -23], [22, -18], [26, 4], [18, 20], [-4, 21], [-24, 14]], A)), { f, rund: 12, lk, ao: 0.45, aoR: 7, win: w + 1.4 });
  for (let i = 0; i < 4; i++) {
    const v = -19 + i * 13, z: [number, number, number][] = greift ? [[12, v, 7], [38, v - 1, 8], [46, v + 9, 7], [28, v + 13, 5]] : [[14, v, 6.5], [44, v * 1.25 + 2, 5.5], [58, v * 1.4 + 8, 7], [80, v * 1.45 + 26, 2.5]];
    b.feinform(glied(G(z, A), 5), { f, rund: 6, lk, ao: 0.5, aoR: 5, win: w });
  }
  b.feinform(glied(G(greift ? [[-8, -22, 8], [18, -26, 7.5], [36, -14, 5]] : [[-6, -20, 7], [20, -34, 6], [44, -30, 2.5]], A), 5), { f, rund: 6, lk, ao: 0.4, aoR: 5, win: w });
}

/** Arm von der Schulter bis zum Handgelenk: Oberarm, darunter Elle und Speiche. */
export function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, vor = zwischen(e, h, 0.93);
  stab(b, neben(e, h, -0.05, 9), neben(e, vor, 1, 8), { w: 11, lk: lk * 0.85, seed: seed + 1, a: 1.4, e: 1.25 });
  stab(b, neben(e, h, 0.02, -7), neben(e, vor, 1, -6), { w: 13.5, lk, seed: seed + 2, a: 1.35, e: 1.35 });
  stab(b, s, e, { w: 16.5, lk, seed: seed + 3, a: 1.6, e: 1.45 });
}

/** Wirbel in einem Kreuz: Körper und Dornfortsatz nach hinten. */
export function wirbel(b: Fellblatt, K: Abb, s: number, lk: number): void {
  const f = gebein(K(0, 0), 16);
  b.feinform(glied(G([[-8 * s, 0, 8 * s], [-34 * s, 9 * s, 4 * s]], K)), { f, rund: 6, lk: lk * 0.9, ao: 0.4, aoR: 5 });
  b.feinform(kurve(F([[-19 * s, -12 * s], [19 * s, -13 * s], [15 * s, 0], [20 * s, 13 * s], [-19 * s, 12 * s], [-14 * s, 0]], K)), { f, rund: 9 * s, lk, ao: 0.55, aoR: 6 });
}
