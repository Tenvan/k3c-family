// Was den Grünen Ritter ausmacht: Blätter, Efeuranken, ein Umhang aus Laub und die gewaltige Axt.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { stoff, type Farbe } from '../foes/tones';
import { blech } from '../foes-worlds/tones';
import { GOLD, GOLD_D, MOOS_D } from './tones';

export const GRUEN = hex('#88c684'), GRUEN_D = hex('#1a4a2c'), LAUB = hex('#6fb040'), LAUB_D = hex('#1e4a24'), LAUB_H = hex('#c4e070'), HERBST = hex('#c88a34');
const HOLZ = hex('#7c5a38'), HOLZ_D = hex('#30211a'), KLINGE = hex('#b4d2b8'), KLINGE_D = hex('#45665a'), SCHNEIDE = hex('#f2fff0');
/** Grüner Stahl, in den Flecken bemoost. */
export const panzer = (o: P2, s = 40): Farbe => (x, y) => {
  const n = fbm((x - o[0]) / s + 40, (y - o[1]) / s + 40, 3, 21), m = fbm((x - o[0]) / (s * 1.3) + 70, (y - o[1]) / (s * 1.3) + 70, 3, 24);
  return mix3(mix3(GRUEN, GRUEN_D, klemme(n * 1.7 - 0.6)), MOOS_D, klemme((m - 0.6) * 4) * 0.5);
};

/** Ein Blatt mit Mittelrippe: fünfzackig wie Efeu oder gebuchtet wie Eiche. w = Richtung der Spitze (Bogenmaß). */
export function blatt(b: Fellblatt, [x, y]: P2, w: number, l: number, f: RGB, lk = 1, eiche = false): void {
  const c = Math.cos(w), s = Math.sin(w), A = (u: number, v: number): P2 => [x + (u * c - v * s) * l, y + (u * s + v * c) * l];
  const halb: [number, number, number?][] = eiche ? [[0.05, 0.08], [0.2, 0.26], [0.34, 0.15], [0.5, 0.36], [0.64, 0.2], [0.82, 0.24]] : [[-0.08, 0.2], [0.08, 0.5, 1], [0.32, 0.24], [0.46, 0.34, 1], [0.62, 0.15]];
  const rand: Pt[] = [...halb.map(([u, v, k]) => [...A(u, -v), k ?? 0] as Pt), [...A(1, 0), 1], ...[...halb].reverse().map(([u, v, k]) => [...A(u, v), k ?? 0] as Pt)];
  b.form(kurve(rand, true, 4), { f, rund: l * 0.3, lk, ao: 0.5, aoR: 7, win: w, glanz: 0.25 });
  b.haar([[...A(0, 0), 2.6], [...A(0.5, 0.03), 3], [...A(0.94, 0), 0.8]], mix3(f, LAUB_H, 0.6), mix3(f, LAUB_H, 0.8), { lk, deck: 0.85, nk: 0.5 });
}
export const laubton = (k: number, herbst = 0.1): RGB => (k < herbst ? mix3(HERBST, LAUB_D, k * 3) : mix3(LAUB_D, mix3(LAUB, LAUB_H, klemme(k * 1.6 - 1)), klemme(k * 1.5)));

/** Efeuranke entlang eines Zugs, abwechselnd links und rechts Blätter. */
export function ranke(b: Fellblatt, p: P2[], n: number, l: number, seed: number, lk = 1): void {
  const r = zufall(seed), m = kurve(p.map(([x, y]) => [x, y] as Pt), false, 8), N = m.length - 1;
  b.haar(m.filter((_q, i) => i % 3 === 0 || i === N).map(([x, y]) => [x, y, 5] as Gl), HOLZ_D, LAUB_D, { lk, nk: 0.8 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.3 + 0.4 * r()) / n, j = Math.min(N - 1, Math.floor(t * N)), w = Math.atan2(m[j + 1][1] - m[j][1], m[j + 1][0] - m[j][0]), s = i % 2 ? 1 : -1;
    blatt(b, [m[j][0], m[j][1]], w + s * (0.8 + 0.6 * r()), l * (0.75 + 0.5 * r()), laubton(0.35 + 0.65 * r(), 0.42), lk);
  }
}

/** Umhang aus Laub in überlappenden Reihen; `schwung` in Grad nach hinten. */
export function laubumhang(b: Fellblatt, B: Abb, schwung: number, lang: number): void {
  const r = zufall(87), w = (schwung * Math.PI) / 180, a = B(-176, -96), c = B(40, -138), H = (u: number, v: number): P2 => {
    const bieg = w * (0.35 + 0.8 * v), l = lang * v;
    return [mix(a[0], c[0], u) + Math.sin(bieg) * l - (0.8 - u) * 90 * v, Math.min(-10, mix(a[1], c[1], u) + Math.cos(bieg) * l)];
  };
  b.form(kurve([H(0, 0), H(1, 0), H(1, 0.5), H(0.9, 0.92), H(0.5, 0.88), H(0.1, 0.94), H(-0.02, 0.5)] as Pt[]), { f: LAUB_D, rund: 50, lk: 0.6, ao: 0.4 });
  const reihen = 10;
  for (let q = reihen; q >= 0; q--) for (let i = 0; i < 7; i++) {
    const v = (q / reihen) * 0.92, u = (i + (q % 2 ? 0.5 : 0) + (r() - 0.5) * 0.4) / 7, k = r();
    blatt(b, H(u, v), Math.PI / 2 - w * (0.4 + 0.8 * v) + (r() - 0.5) * 0.7, 78 + 34 * r(), laubton(0.2 + 0.7 * k * (1 - 0.35 * v), 0.3 * v + 0.05), 0.72 + 0.14 * k, k > 0.4);
  }
}

/** Abstand von der Hand bis zum Ende des Schafts. */
export const AXT = 600;
/** Die Axt: knorriger Schaft, gewaltiges Mondblatt zur Schlagseite, hinten ein Dorn. `seite` kippt das Blatt (1 = quer, 0 = von der Kante). */
export function axt(b: Fellblatt, h: P2, w: number, seite: number, lk = 1): void {
  const K0 = kreuz(h, 180 - w), K: Abb = (x, y) => K0(x * (y < -250 ? seite : 1), y), win = ((90 - w) * Math.PI) / 180, m = K0(90, -500);
  b.form(glied(G([[4, 250, 15], [-4, 130, 20], [5, 0, 19], [-5, -180, 20], [5, -360, 20], [0, -AXT, 23]], K)), { f: stoff(HOLZ, HOLZ_D, 30, 9, h), rund: 19, lk, ao: 0.45, win, glanz: 0.15 });
  b.form(glied(G([[4, 250, 21], [5, 274, 12]], K)), { f: GOLD_D, rund: 14, lk, ao: 0.4, glanz: 0.9 });
  b.feinform(kurve(F([[-20, -540, 1], [-96, -520], [-168, -482, 1], [-104, -474], [-20, -446, 1]], K)), { f: blech(KLINGE, KLINGE_D, 13, m), rund: 18, lk, ao: 0.5, win, glanz: 0.8 }, 0.7);
  const aussen: Pt[] = [[150, -286, 1], [232, -370], [268, -490], [240, -614], [164, -704, 1]];
  b.feinform(kurve(F([[-26, -560, 1], [44, -572], [104, -632], ...[...aussen].reverse(), [108, -360], [52, -420], [-26, -428, 1]], K), true, 7), { f: blech(KLINGE, KLINGE_D, 12, m), rund: 34, lk, ao: 0.6, aoR: 14, win: win + 0.5, glanz: 0.7 }, 0.7);
  b.feinform(kurve(F([...aussen, [196, -600], [222, -490], [194, -380]], K)), { f: SCHNEIDE, rund: 9, lk, ao: 0, win: win + 1.5, glanz: 1.3 }, 0.8);
  // Goldene Triskele und Bänder am Auge
  for (let q = 0; q < 3; q++) b.strich(Array.from({ length: 10 }, (_v, i): Gl => {
    const a = q * 2.094 + i * 0.5, d = 6 + i * 5.2;
    return [...K(112 + Math.cos(a) * d, -496 + Math.sin(a) * d), 6];
  }), GOLD, { lk, glanz: 0.9 });
  for (const y of [-430, -560]) b.form(glied(G([[-30, y, 10], [32, y, 10]], K)), { f: GOLD, rund: 9, lk, ao: 0.5, aoR: 7, glanz: 1 });
  const schaft: P2[] = [[-14, 190], [16, 110], [-16, -70], [16, -170], [-16, -270], [14, -370]];
  ranke(b, schaft.slice(2).map(([x, y]) => K(x, y)), 7, 44, 88, lk);
  ranke(b, schaft.slice(0, 2).map(([x, y]) => K(x, y)), 2, 38, 89, lk);
}

/** Blätter, die der Wind des Hiebs oder der Tod davonträgt; t in Bildern seit dem Loslassen. */
export interface Flugblatt { los: number; vx: number; vy: number; ph: number; k: number; q: P2 }
export function flugblaetter(n: number, seed: number, bis: number): Flugblatt[] {
  const r = zufall(seed);
  return Array.from({ length: n }, () => ({ los: bis * r(), vx: -52 + 74 * r(), vy: -24 - 60 * r(), ph: 6.283 * r(), k: r(), q: [r() - 0.5, r() - 0.5] }));
}
export const flugort = (f: Flugblatt, s: number, [x, y]: P2): P2 => [x + f.q[0] * 240 + f.vx * Math.min(s, 8) + 22 * Math.sin(s * 0.8 + f.ph) * glatt(0, 3, s), Math.min(-8, y + f.q[1] * 420 + f.vy * Math.min(s, 3) + 5.5 * s * s * (0.5 + f.k))];
