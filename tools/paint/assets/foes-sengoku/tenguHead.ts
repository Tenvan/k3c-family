// Kopf des Tengu: zinnoberrote Haut, lange steife Nase, weiße Brauen und Mähne, darauf das kleine schwarze Käppchen (Tokin) der Bergmönche.
import { glied, hex, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { stoff } from '../foes/tones';
import { HOHL, LACK, LACK_D, ROT } from './tones';

export const AUGEN = [{ u: 56, v: -6, l: 15 }, { u: 96, v: -7, l: 10 }];

const ROTHAUT = hex('#c8382a');
const ROTHAUT_D = hex('#5c1014');
const ROTHAUT_H = hex('#f58a5e');
const HAAR = hex('#ece8ee');
const HAAR_D = hex('#8a849c');

/** Strähne im Kopfkreuz; `weht` zieht ihre Spitze. */
const straehne = (b: Fellblatt, K: Abb, p: Gl[], o: { k: number; weht?: number; lk?: number }) => b.haar(G(p.map(([x, y, w], i): Gl => [x - (o.weht ?? 0) * (i / (p.length - 1)) ** 2, y, w]), K), mix3(HAAR_D, HAAR, o.k * 0.6), mix3(HAAR_D, HAAR, 0.35 + o.k * 0.65), { nk: 0.7, lk: o.lk ?? 1 });

/** Wilde weiße Mähne nach hinten und unten. */
function maehne(b: Fellblatt, K: Abb, weht: number): void {
  const r = zufall(52);
  for (let i = 0; i < 30; i++) {
    const t = (i + r()) / 30, w = mix(-2.5, -4.35, t), l = 90 + 90 * r() + 60 * Math.sin(Math.PI * t), x = 14 + Math.cos(w) * 66, y = -14 + Math.sin(w) * 66 * 0.95;
    straehne(b, K, [[x, y, 13], [x + Math.cos(w) * l * 0.5, y + Math.sin(w) * l * 0.5 + 8, 12], [x + Math.cos(w - 0.24) * l, y + Math.sin(w - 0.24) * l + 34, 1]], { k: r(), weht: weht * (0.5 + 0.6 * r()), lk: 0.85 });
  }
}

export function kopf(b: Fellblatt, K: Abb, maul: number, weht: number): void {
  const t = maul * 24, haut = stoff(ROTHAUT, ROTHAUT_D, 24, 5, K(0, 0));
  b.form(glied(G([[-20, 110, 44], [14, 40, 46]], K)), { f: haut, rund: 26, ao: 0.4, lk: 0.75 });
  maehne(b, K, weht);
  b.feinform(kurve(F([[-44, -40], [-20, -84], [40, -96], [92, -76], [106, -40], [104, -8], [112, 30], [100, 62 + t], [66, 82 + t], [14, 70 + t * 0.6], [-34, 30]], K)), { f: haut, rund: 34, ao: 0.5, win: 1.1 }, 0.8);
  b.wulst(glied(G([[36, 26, 15], [60, 20, 12]], K)), 1, 14, 0.18).wulst(glied(G([[30, -6, 7], [70, -8, 8], [100, -8, 5]], K)), -1, 9, -0.3);
  // Mund mit Hauern
  b.feinform(kurve(F([[62, 46], [92, 42], [112, 46], [104, 54 + t], [76, 58 + t]], K)), { f: HOHL, rund: 6, ao: 0.4, lk: 0.5 });
  for (const [x, l] of [[72, 15], [100, 13]]) b.haar(G([[x, 58 + t, 5], [x + 2, 58 + t - l, 0.8]], K), hex('#f4ecd8'), undefined, { fein: 0.8 });
  // Ohr
  b.feinform(kurve(F([[-4, -18], [-34, -46, 1], [-22, -4], [-10, 20], [6, 10]], K)), { f: haut, rund: 9, ao: 0.5, aoR: 7 });
  // Nase: lang, leicht gehoben, vorn rund
  b.feinform(glied(G([[88, 0, 17], [124, -2, 16], [172, -10, 14], [216, -22, 13], [226, -25, 11]], K)), { f: (x, y) => mix3(ROTHAUT, ROTHAUT_H, 0.25 + 0.2 * Math.sin((x + y) * 0.09)), rund: 15, ao: 0.7, aoR: 9, win: -0.15, glanz: 0.5 });
  b.haar(G([[100, -10, 3], [160, -18, 4.5], [214, -31, 3]], K), ROTHAUT_H, undefined, { glanz: 0.9, fein: 0.5 });
  // Augenhöhlen, Brauen
  for (const a of AUGEN) b.feinform(kurve(F([[a.u - a.l * 1.3, a.v - 4], [a.u, a.v - 9], [a.u + a.l * 1.2, a.v], [a.u, a.v + 9]], K)), { f: HOHL, rund: 5, ao: 0.4, lk: 0.5 });
  const r = zufall(9);
  for (let i = 0; i < 9; i++) straehne(b, K, [[108 - i * 9, -12 - i * 2.4, 5], [92 - i * 10, -30 - i * 3, 7], [64 - i * 13, -40 - i * 5 - r() * 10, 1]], { k: 0.4 + 0.6 * r() });
  // Schnurrbart und Bart
  for (let i = 0; i < 7; i++) straehne(b, K, [[106 - i * 6, 36, 6], [84 - i * 9, 46 + i * 2, 7], [52 - i * 9, 72 + i * 7, 1]], { k: 0.3 + 0.7 * r(), weht: weht * 0.2 });
  for (let i = 0; i < 12; i++) straehne(b, K, [[104 - i * 8, 72 + t - i, 9], [98 - i * 9, 116 + t, 10], [84 - i * 8 + r() * 12, 176 + t + 40 * Math.sin(i * 0.3) + r() * 26, 1]], { k: r(), weht: weht * 0.45 });
  // Tokin: achteckiges Käppchen mit roter Schnur unter dem Kinn
  b.strich(G([[40, -84, 4], [20, -30, 4], [34, 50, 4], [66, 84 + t, 4]], K), ROT, { ao: 0.4, aoR: 5 });
  b.feinform(kurve(F([[24, -84, 1], [30, -126], [60, -142], [92, -122], [98, -76, 1], [60, -74]], K)), { f: LACK, rund: 20, ao: 0.6, aoR: 9, glanz: 1.2 });
  for (const x of [46, 62, 78]) b.haar(G([[x, -78, 2.5], [60 + (x - 62) * 0.5, -136, 1.5]], K), LACK_D, undefined, { fein: 0.6 });
  b.strich(G([[22, -82, 5], [60, -74, 5], [100, -76, 5]], K), hex('#d8a440'), { glanz: 0.8 });
}
