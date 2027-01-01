// Kopf des Oni: zwei Hörner, schwere Brauen, breite Nase, vorgeschobener Unterkiefer mit Hauern und eine wilde Mähne.
import { glied, hex, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { stoff } from '../foes/tones';
import { ELFENBEIN, ELFENBEIN_D, GOLD, HOHL } from './tones';

export const AUGEN = [{ u: 42, v: -24, l: 24 }, { u: 108, v: -25, l: 16 }];
export const HAUT = hex('#d2402c');
export const HAUT_D = hex('#5a1016');
export const HAUT_H = hex('#ff9a68');
const MAEHNE = hex('#2a1d2c');
const MAEHNE_H = hex('#8a5a78');

/** Mähne: dichte Strähnen nach hinten und über die Schultern; `weht` zieht ihre Spitzen. */
function maehne(b: Fellblatt, K: Abb, weht: number, vorn: boolean): void {
  const r = zufall(vorn ? 62 : 61), n = vorn ? 12 : 44;
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n, w = vorn ? mix(-1.3, -2.5, t) : mix(-1.25, -4.3, t), l = vorn ? 70 + 40 * r() : 130 + 130 * r() + 70 * Math.sin(Math.PI * t), x = 6 + Math.cos(w) * 88, y = -14 + Math.sin(w) * 92, k = r();
    const p: Gl[] = [[x, y, 19], [x + Math.cos(w) * l * 0.5, y + Math.sin(w) * l * 0.5 + 12, 18], [x + Math.cos(w - 0.2) * l - weht, y + Math.sin(w - 0.2) * l + 50, 1]];
    b.haar(G(p, K), MAEHNE, mix3(MAEHNE, MAEHNE_H, k * k), { nk: 0.75, lk: vorn ? 1 : 0.8, glanz: 0.5 });
  }
}

/** Geringeltes Horn aus zwei Gliedern. */
function horn(b: Fellblatt, K: Abb, x: number, y: number, s: number, lk: number): void {
  const p: Gl[] = [[x, y, 25 * s], [x + 20 * s, y - 62 * s, 21 * s], [x + 50 * s, y - 118 * s, 14 * s], [x + 50 * s, y - 176 * s, 1.5]];
  b.form(glied(G(p, K), 5), { f: mix3(ELFENBEIN, ELFENBEIN_D, 0.2), rund: 18 * s, lk, ao: 0.6, aoR: 10, glanz: 0.9 });
  for (let i = 0; i < 4; i++) {
    const t = 0.08 + i * 0.14, u = x + 22 * s * (t * 2.4), v = y - 190 * s * t, q = 24 * s * (1 - t * 0.8);
    b.strich(G([[u - q, v - 3, 3], [u, v + 7, 4.5], [u + q, v - 3, 3]], K), ELFENBEIN_D, { lk, nur: true });
  }
  b.form(glied(G([[x - 15 * s, y + 4, 14 * s], [x + 18 * s, y + 6, 14 * s]], K)), { f: GOLD, rund: 11, lk, ao: 0.6, aoR: 8, glanz: 1 });
}

export function kopf(b: Fellblatt, K: Abb, maul: number, weht: number): void {
  const t = maul * 46, haut = stoff(HAUT, HAUT_D, 40, 7, K(0, 0));
  b.form(glied(G([[-50, 130, 96], [0, 60, 92]], K)), { f: haut, rund: 50, ao: 0.4, lk: 0.75 });
  maehne(b, K, weht, false);
  horn(b, K, 84, -92, 0.86, 0.66);
  // Spitzes Ohr
  b.feinform(kurve(F([[-30, -20], [-86, -76, 1], [-66, -10], [-40, 26], [-14, 14]], K)), { f: haut, rund: 14, ao: 0.5 });
  b.feinform(kurve(F([[-62, -30], [-50, -96], [20, -124], [92, -108], [126, -62], [128, -10], [142, 30], [128, 62], [60, 74], [-30, 66], [-62, 22]], K)), { f: haut, rund: 54, ao: 0.6, win: 1.1, glanz: 0.35 }, 0.8);
  // Rachen und Unterkiefer
  b.feinform(kurve(F([[30, 54], [100, 44], [140, 50], [138, 76 + t], [90, 92 + t], [34, 88 + t]], K)), { f: HOHL, rund: 10, ao: 0.4, lk: 0.5 });
  for (let i = 0; i < 5; i++) b.haar(G([[52 + i * 19, 56 - i, 8], [53 + i * 19, 72 - i, 2]], K), ELFENBEIN, undefined, { fein: 0.7, glanz: 0.7 });
  b.feinform(kurve(F([[-50, 30], [-6, 64], [34, 80 + t], [92, 82 + t], [150, 66 + t], [162, 92 + t], [140, 132 + t], [84, 152 + t], [14, 136 + t * 0.8], [-40, 88]], K)), { f: haut, rund: 36, ao: 0.6, win: 1, glanz: 0.35 }, 0.8);
  for (const [x, l, k] of [[136, 58, 0.85], [66, 74, 1]]) b.form(glied(G([[x, 92 + t, 14 * k], [x + 8, 64 + t, 12 * k], [x + 2, 92 + t - l, 1.5]], K)), { f: ELFENBEIN, rund: 11, lk: k, ao: 0.6, aoR: 9, glanz: 1 });
  // Nase, Backen, Brauen
  b.wulst(glied(G([[16, 10, 18], [50, 24, 20]], K)), 1, 20, 0.2);
  b.feinform(kurve(F([[78, -14], [104, -22], [134, 6], [150, 30], [132, 44], [92, 44], [70, 28]], K)), { f: haut, rund: 22, ao: 0.6, aoR: 10, win: 0.8, glanz: 0.5 });
  b.haar(G([[104, 32, 4], [114, 28, 7], [122, 34, 3]], K), HAUT_D, undefined, { fein: 0.8 });
  for (const a of AUGEN) b.feinform(kurve(F([[a.u - a.l * 1.35, a.v - 2], [a.u, a.v - a.l * 0.66], [a.u + a.l * 1.3, a.v + 3], [a.u, a.v + a.l * 0.7]], K)), { f: HOHL, rund: 7, ao: 0.5, lk: 0.5 });
  b.form(glied(G([[-4, -62, 11], [40, -50, 18], [84, -36, 17], [132, -44, 12]], K)), { f: haut, rund: 15, ao: 0.7, aoR: 10, win: 0.3 });
  b.wulst(glied(G([[60, -96, 6], [72, -58, 8]], K)), -1, 9, -0.26).wulst(glied(G([[96, -92, 6], [92, -56, 8]], K)), -1, 9, -0.26);
  const r = zufall(8);
  for (let i = 0; i < 11; i++) b.haar(G([[128 - i * 12, -48 - Math.abs(i - 4) * 2, 8], [112 - i * 13, -66 - i * 2, 9], [84 - i * 15, -74 - i * 4 - r() * 14, 1]], K), MAEHNE, mix3(MAEHNE, MAEHNE_H, r() * 0.7), { nk: 0.7 });
  // Kinnbart
  for (let i = 0; i < 13; i++) b.haar(G([[138 - i * 12, 126 + t + i, 11], [132 - i * 13, 168 + t, 11], [108 - i * 12 + r() * 18 - weht * 0.3, 208 + t + 34 * Math.sin(i * 0.26) + r() * 20, 1]], K), MAEHNE, mix3(MAEHNE, MAEHNE_H, r() * 0.8), { nk: 0.75 });
  maehne(b, K, weht, true);
  horn(b, K, 16, -100, 1, 1);
}
