// Kopf des Schwarzen Hunds in den Kopfeinheiten des Wolfs: breiter Schädel, schwerer Fang mit hängenden Lefzen, Schlappohren und ein einziges Glutauge, groß wie eine Untertasse.
import { glatt, glied, hex, klemme, kurve, mix, mix3, type Pt, type RGB } from '../../core';
import { bueschel, type Fellblatt } from '../foes/fur';
import { F, G, type Abb, type P2 } from '../foes/rig';
import type { Gerippe } from '../foes/wolfPose';

export const PECH = hex('#272a3c'), PECH_D = hex('#07070d'), PECH_H = hex('#7f8fb8'), MOND = hex('#c4d6f2');
/** Das Auge in Kopfeinheiten. */
export const AUGE: P2 = [84, -34];
const ZAHN = hex('#f0ead6'), RACHEN = hex('#5a1030'), ZUNGE = hex('#a8405c'), NASE = hex('#15141c');
type Zufall = () => number;

/** Schlappohr: hängt vom Scheitel und weht nach hinten, je weiter es angelegt ist. */
function ohr(b: Fellblatt, K: Abb, r: Zufall, [x0, y0]: P2, legt: number, lk: number): void {
  const w = 0.25 + legt * 0.95, c = Math.cos(w), s = Math.sin(w), O: Abb = (x, y) => K(x0 + x * c - y * s, y0 + x * s + y * c);
  b.form(kurve(F([[-26, -14], [16, -22], [44, 10], [50, 76], [28, 146], [-8, 176, 1], [-40, 126], [-46, 48]], O)), { f: mix3(PECH, PECH_H, 0.22), rund: 22, lk, ao: 0.9, aoR: 20 });
  for (let i = 0; i < 12; i++) {
    const t = i / 12, k = r();
    b.bogenhaar(G([[mix(-24, 30, k), 4 + 76 * t, 7], [mix(-30, 34, k), 50 + 78 * t, 8], [mix(-26, 20, k), 96 + 82 * t, 0.8]], O), PECH, k > 0.5 ? PECH_H : PECH, { lk, nk: 0.5, deck: 0.8 });
  }
}

/** Reißzähne entlang einer Linie; `s` +1 wachsen nach unten. */
function zaehne(b: Fellblatt, K: Abb, liste: [number, number, number][], s: number): void {
  for (const [x, y, l] of liste) b.feinform(kurve(F([[x - 6, y, 1], [x + 7, y, 1], [x + 4, y + s * l * 0.6], [x + 1, y + s * l, 1], [x - 4, y + s * l * 0.5]], K)), { f: ZAHN, rund: 5, ao: 0.25, aoR: 4, glanz: 0.5 }, 0.85);
}

function unterkiefer(b: Fellblatt, K: Abb, auf: number): void {
  const w = auf * 0.62, c = Math.cos(w), s = Math.sin(w), U: Abb = (x, y) => K(36 + (x - 36) * c - (y - 22) * s, 22 + (x - 36) * s + (y - 22) * c);
  b.form(kurve([...F([[40, 10], [130, 22], [206, 14]], K), ...F([[196, 34], [120, 48], [40, 44]], U)] as Pt[]), { f: RACHEN, rund: 14, ao: 0, lk: 0.6 });
  if (auf > 0.2) b.form(glied(G([[70, 34, 14], [130, 30, 15], [178, 24, 11]], U)), { f: ZUNGE, rund: 12, ao: 0.3, glanz: 0.5 });
  b.form(kurve(F([[20, 26], [90, 46], [160, 40], [196, 26], [206, 40], [190, 62], [120, 82], [40, 90], [-10, 66]], U)), { f: mix3(PECH_D, PECH, 0.45), rund: 24, ao: 0.4, lk: 0.9 });
  zaehne(b, U, [[184, 34, 32], [160, 40, 15], [140, 43, 17], [118, 45, 14]], -1);
}

/** Zotteln an Wange, Kehle und Scheitel. */
function zotteln(b: Fellblatt, K: Abb, r: Zufall, w: number): void {
  for (let i = 0; i < 46; i++) {
    const x = mix(66, -74, i / 46) + (r() - 0.5) * 26, y = mix(-64, 78, r()), k = r(), tief = klemme((y + 10) / 80);
    bueschel(b, r, { ort: K(x, y), w: Math.PI + w - 0.35 - 0.95 * tief, l: 50 + 54 * k + 26 * tief, b: 9, grund: mix3(PECH_D, PECH, k), licht: k > 0.84 ? MOND : PECH_H, n: 2, nk: 0.5, deck: 0.92 });
  }
}

export function kopf(b: Fellblatt, g: Gerippe, r: Zufall): void {
  const K: Abb = (x, y) => g.kopf(x * 1.1, y * 1.1), { o } = g, fell = (_x: number, _y: number): RGB => mix3(PECH, PECH_D, 0.25);
  ohr(b, K, r, [20, -74], o.ohr, 0.5);
  unterkiefer(b, K, klemme(o.kiefer));
  // Schädel mit steilem Stopp, kantiger Fang, schwere Lefze
  b.form(kurve(F([[-84, -60], [-20, -98], [44, -96], [92, -74], [116, -44], [168, -40], [208, -34], [220, -8], [208, 20], [188, 44], [150, 52], [118, 40], [70, 48], [10, 74], [-60, 80], [-96, 20]], K)), { f: fell, rund: 48, ao: 0.5, win: g.kopfW + 0.2, glanz: 0.2 });
  b.wulst(glied(G([[112, -46, 8], [122, -30, 9]], K)), -0.6, 12, -0.2).wulst(glied(G([[134, -28, 10], [196, -22, 9]], K)), 0.8, 10, 0.12).wulst(glied(G([[140, 20, 12], [188, 18, 13]], K)), 0.7, 12, 0.1).wulst(glied(G([[20, 20, 30], [60, 24, 22]], K)), 0.5, 24, 0.08);
  for (const x of [146, 162, 178]) b.wulst(glied(G([[x, -36, 4], [x + 5, -18, 5], [x - 3, -4, 4]], K)), -0.8 * o.zaehne, 6, -0.2 * o.zaehne);
  b.feinform(kurve(F([[196, -44], [222, -42], [232, -24], [222, -8], [204, -14]], K)), { f: NASE, rund: 10, ao: 0.4, aoR: 6, glanz: 1.2 }, 0.8);
  zaehne(b, K, [[196, 26, 38], [170, 40, 16], [150, 44, 20], [130, 40, 16]], 1);
  // Augenhöhle: ein schwarzer Trichter um die Glut
  b.feinform(kurve(Array.from({ length: 10 }, (_v, i) => [...K(AUGE[0] + Math.cos(i * 0.628) * 36, AUGE[1] + Math.sin(i * 0.628) * 29)] as Pt)), { f: PECH_D, rund: 9, ao: 0, lk: 0.3 }, 0.6);
  b.haar(G([[46, -58, 6], [84, -76, 11], [126, -54, 4]], K), PECH, PECH_H, { nk: 0.8, glanz: 0.4 });
  zotteln(b, K, r, g.kopfW);
  ohr(b, K, r, [-14, -78], o.ohr, 1);
  for (let i = 0; i < 12; i++) bueschel(b, r, { ort: K(mix(66, -60, i / 12), -88 + 8 * r()), w: Math.PI + g.kopfW + 0.15 + 0.5 * o.kamm * glatt(0, 1, r()), l: 44 + 40 * r(), b: 8, grund: PECH_D, licht: r() > 0.6 ? MOND : PECH_H, n: 2, nk: 0.8 });
}
