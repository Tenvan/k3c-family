// Kopf des Yurei: totenblasses Gesicht hinter einem Vorhang aus schwarzem Haar, auf der Stirn das weiße Dreieckstuch der Toten.
import { glied, hex, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type P2 } from '../foes/rig';
import { stoff } from '../foes/tones';
import { streifen, type Gerippe } from '../foes-mine/ghostPose';
import { HOHL } from './tones';

/** Das nahe Auge glimmt durch eine Lücke im Haar, das ferne nur schwach. */
export const AUGEN = [{ u: 58, v: -2, l: 17, k: 1.1 }, { u: 100, v: -3, l: 10, k: 0.5 }];
export const BLASS = hex('#dfe8ee');
export const BLASS_D = hex('#7d8ba6');
const HAAR = hex('#12101a');
const HAAR_H = hex('#4f5f8c');

/** Strähne ab einem Punkt am Kopf; sie fällt und weht wie die Bahnen des Kimonos. */
function straehne(b: Fellblatt, g: Gerippe, o: { von: P2; knick: P2; l: number; w: number; n: number; k: number; lk: number; zug: number }): void {
  const s = streifen({ ...g.o, zug: g.o.zug * o.zug, wind: g.o.wind * 0.45, lang: 1 }, g.kopf(...o.knick), o.l, o.w, o.n), p: Gl[] = [[...g.kopf(...o.von), o.w * 0.7], ...s.map(([x, y, w]): Gl => [x, y, Math.max(0.8, w)])];
  b.haar(p, HAAR, mix3(HAAR, HAAR_H, o.k * o.k), { lk: o.lk, nk: 0.7, glanz: 0.9 });
}

/** Haar hinter dem Leib: fällt bis unter die Hüfte. */
export function haarHinten(b: Fellblatt, g: Gerippe): void {
  const r = zufall(71);
  for (let i = 0; i < 26; i++) {
    const t = (i + r()) / 26;
    straehne(b, g, { von: [mix(10, -60, t), -92 + 20 * t], knick: [mix(-50, -92, t), mix(-20, 20, r())], l: 430 + 190 * r(), w: 15, n: i * 0.35, k: r(), lk: 0.72, zug: 0.9 });
  }
}

export function kopf(b: Fellblatt, g: Gerippe): void {
  const K = g.kopf, t = g.o.maul * 30, r = zufall(72);
  b.form(glied(G([[-24, 116, 34], [6, 54, 40]], K)), { f: stoff(BLASS, BLASS_D, 26, 4, K(0, 0)), rund: 22, ao: 0.5, lk: 0.7 });
  b.feinform(kurve(F([[-40, -50], [10, -92], [74, -84], [104, -44], [106, 0], [118, 24], [106, 38], [104, 62 + t * 0.6], [76, 96 + t], [34, 84 + t * 0.6], [-20, 40]], K)), { f: stoff(BLASS, BLASS_D, 30, 5, K(0, 0)), rund: 34, ao: 0.5, win: 1.2 }, 0.8);
  // Tiefe Augenhöhlen, aufgerissener Mund
  for (const a of AUGEN) b.feinform(kurve(F([[a.u - a.l * 1.5, a.v], [a.u, a.v - a.l * 1.05], [a.u + a.l * 1.3, a.v + 1], [a.u, a.v + a.l * 1.15]], K)), { f: mix3(HOHL, hex('#3a3f66'), 0.2), rund: 8, ao: 0.4, lk: 0.45 });
  b.feinform(kurve(F([[66, 52], [86, 46], [102, 52], [98, 64 + t], [82, 74 + t * 1.1], [68, 64 + t]], K)), { f: HOHL, rund: 7, ao: 0.4, lk: 0.4 });
  // Scheitel, dann der Vorhang vor dem Gesicht – die Lücke am nahen Auge bleibt frei
  b.form(kurve(F([[-88, -10], [-76, -74], [-20, -116], [42, -112], [90, -80], [60, -66], [10, -60], [-30, -24], [-46, 30], [-84, 40]], K)), { f: mix3(HAAR, HAAR_H, 0.12), rund: 36, ao: 0.5, glanz: 0.9 });
  for (let i = 0; i < 34; i++) {
    const q = (i + r()) / 34, x = mix(-72, 112, q), nah = Math.abs(x - 60) < 20;
    if (nah && i % 5) continue;
    straehne(b, g, { von: [mix(-20, 40, q), -106 + 14 * Math.abs(q - 0.4)], knick: [x, mix(-44, -20, r()) + 10 * Math.abs(q - 0.5)], l: (x > 76 ? 200 : 330) + 120 * r(), w: 9 + 5 * r(), n: i * 0.27 + 2, k: r(), lk: 1, zug: 0.55 });
  }
  // Dreieckstuch (Tenkan) mit Band
  b.strich(G([[-82, -42, 5], [0, -70, 6], [96, -66, 5]], K), BLASS, { ao: 0.5, aoR: 6 });
  b.feinform(kurve(F([[16, -62, 1], [56, -152, 1], [98, -58, 1], [56, -54]], K)), { f: mix3(BLASS, hex('#ffffff'), 0.5), rund: 9, ao: 0.6, aoR: 9 });
  b.haar(G([[56, -140, 2], [54, -100, 3], [56, -62, 2]], K), BLASS_D, undefined, { deck: 0.6 });
}
