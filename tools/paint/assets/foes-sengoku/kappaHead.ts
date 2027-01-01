// Kopf des Kappa: runder Froschschädel, kurzer Hornschnabel, nasser Haarkranz und darin die Schale mit Flusswasser. Ohne das Wasser verliert er seine Kraft.
import { glied, hex, kurve, mix, mix3, zufall, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Gerippe } from '../foes/greedPose';
import { F, G, type Abb } from '../foes/rig';
import { HAUT, HAUT_D, HAUT_H, haut } from './kappaSkin';
import { GOLD_H, HOHL } from './tones';

export const AUGEN = [{ u: 50, v: -18, l: 19 }, { u: 112, v: -16, l: 13 }];
/** Mitte der Wasserschale im Kopfkreuz. */
export const SCHALE = [-4, -118];

const HORN = hex('#e0a640');
const HORN_D = hex('#7a4518');
const HAAR = hex('#15131c');
const HAAR_H = hex('#4a5a72');
const WASSER = hex('#7fd0e6');

function schnabel(b: Fellblatt, K: Abb, maul: number): void {
  const t = maul * 46, f = (x: number, y: number) => mix3(HORN, HORN_D, 0.5 + 0.5 * Math.sin(x * 0.05 + y * 0.09) * 0.4);
  b.feinform(kurve(F([[52, 34 + t * 0.4], [110, 36 + t * 0.7], [156, 42 + t], [150, 56 + t], [104, 66 + t], [54, 62 + t * 0.6]], K)), { f: HORN_D, rund: 12, ao: 0.4, glanz: 0.7 });
  if (t > 5) b.feinform(kurve(F([[50, 22], [150, 32], [140, 46 + t * 0.9], [56, 40 + t * 0.5]], K)), { f: HOHL, rund: 8, ao: 0.4, lk: 0.5 });
  b.feinform(kurve(F([[44, 8], [84, -10], [132, -2], [168, 24], [178, 46, 1], [156, 42], [110, 36], [48, 36]], K)), { f, rund: 20, ao: 0.5, win: 0.3, glanz: 1.1 });
  b.strich(G([[62, 2, 3], [100, -2, 4], [142, 12, 3]], K), GOLD_H, { a: 0.8, glanz: 1 });
  b.haar(G([[126, 10, 2], [136, 13, 4.5], [144, 18, 2]], K), HORN_D, undefined, { fein: 0.8 });
}

function auge(b: Fellblatt, K: Abb, u: number, v: number, l: number, lk: number): void {
  b.feinform(kurve(F([[u - l * 1.7, v + 2], [u - l, v - l * 1.1], [u + l * 0.6, v - l * 1.2], [u + l * 1.6, v - 2], [u + l * 0.8, v + l], [u - l, v + l * 0.95]], K)), { f: HAUT_D, rund: 9, ao: 0.4, lk });
  b.feinform(kurve(F([[u - l * 1.1, v + 1], [u, v - l * 0.62], [u + l * 1.1, v], [u, v + l * 0.6]], K)), { f: HOHL, rund: 5, ao: 0.3, lk: 0.5 });
  b.haar(G([[u - l * 1.9, v - l * 0.5, 2], [u, v - l * 1.15, 7], [u + l * 1.7, v - l * 0.1, 2]], K), HAUT_D, HAUT, { lk, fein: 0.7 });
}

/** Haarkranz: Strähnen rund um die Schale, vorn kurz, hinten länger und nass. */
function kranz(b: Fellblatt, g: Gerippe, hinten: boolean): void {
  const K = g.kopf, r = zufall(hinten ? 91 : 92), n = hinten ? 16 : 26, zug = g.wehen[0] * 0.14;
  for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.7) / n, x = mix(-92, 88, t), y = -98 + 16 * Math.sin(Math.PI * t) * (hinten ? -0.6 : 1), l = (hinten ? 60 : 50) + 22 * r() + 52 * (1 - t) ** 2, w = (t - 0.52) * 1.5, k = r();
    b.haar(G([[x * 0.94, y, 7], [x + Math.sin(w) * l * 0.55 + zug * 0.4, y + Math.cos(w) * l * 0.5, 10], [x + Math.sin(w * 1.15) * l + zug, y + Math.cos(w) * l, 0.8]], K), HAAR, mix3(HAAR, HAAR_H, k * k), { nk: 0.8, lk: hinten ? 0.6 : 1, glanz: 0.6 });
  }
}

export function kopf(b: Fellblatt, g: Gerippe): void {
  const K = g.kopf, maul = g.h.maul;
  kranz(b, g, true);
  b.feinform(kurve(F([[-88, -66], [-40, -104], [30, -106], [84, -76], [104, -30], [96, 26], [66, 66 + maul * 20], [6, 82 + maul * 12], [-58, 62], [-96, 10]] as Pt[], K)), { f: haut(K(0, 0), 31), rund: 54, ao: 0.6, win: 0.5, glanz: 0.35 }, 0.8);
  b.wulst(glied(G([[-40, 30, 10], [6, 52, 14], [54, 50, 8]], K)), 0.9, 15, 0.16).wulst(glied(G([[-30, 2, 6], [14, 22, 8], [46, 14, 5]], K)), -0.9, 10, -0.26);
  schnabel(b, K, maul);
  auge(b, K, AUGEN[1].u - 4, AUGEN[1].v, AUGEN[1].l, 0.8);
  auge(b, K, AUGEN[0].u, AUGEN[0].v, AUGEN[0].l, 1);
  for (const [x, y, d] of [[-50, -22, 9], [-64, 8, 6], [-28, -44, 7], [-44, 34, 6], [-10, 62, 5]]) b.form(glied(G([[x - d, y, d * 0.8], [x + d, y, d * 0.7]], K)), { f: HAUT_H, rund: 5, ao: 0.3, aoR: 3, a: 0.8, nur: true });
  // Schale: Rand hinten, Wasser, Rand vorn
  const oval = (rx: number, ry: number, y: number) => kurve(F([0, 1, 2, 3, 4, 5, 6, 7].map((i): Pt => [SCHALE[0] + rx * Math.cos((i * Math.PI) / 4), y + ry * Math.sin((i * Math.PI) / 4)]), K));
  b.feinform(oval(98, 27, -108), { f: mix3(HAUT_D, HAUT, 0.5), rund: 14, ao: 0.5 });
  b.feinform(oval(90, 20, -114), { f: hex('#e6dcc0'), rund: 8, ao: 0.3, glanz: 0.9 });
  b.feinform(oval(77, 14, -115), { f: (x, y) => mix3(WASSER, hex('#2c7f9c'), 0.5 + 0.5 * Math.sin(x * 0.07 + y * 0.2)), rund: 4, ao: 0.2, glanz: 1.6, flach: 0.3 });
  b.strich(G([[-50, -118, 2], [-16, -122, 3.4], [22, -121, 2]], K), [0.95, 1, 1], { glanz: 1.5, a: 0.9 });
  kranz(b, g, false);
}
