// Helm des Grünen Ritters: spitzes Visier mit Sehschlitz, Kranz aus Efeu, ausladendes Hirschgeweih, darunter quillt ein Bart aus Moos und Ranken hervor.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { moos } from '../foes-worlds/bogHead';
import { blatt, GRUEN_D, LAUB, LAUB_D, LAUB_H, laubton, panzer } from './knightGear';
import { GOLD } from './tones';

const HORN = hex('#b08a58'), HORN_D = hex('#4a3322'), HORN_H = hex('#f0dcae');
export const AUGEN = [{ u: 46, v: -10, l: 20 }, { u: 98, v: -14, l: 13 }];

/** Geweihstange mit Enden: [Stelle auf der Stange, Zielversatz x, y, Dicke]. */
function stange(b: Fellblatt, K: Abb, p: Gl[], enden: [number, number, number, number][], lk: number): void {
  const f = (x: number, y: number): RGB => mix3(HORN, HORN_D, klemme(fbm(x / 14 + 20, y / 34 + 20, 3, 14) * 1.7 - 0.5));
  for (const [i, dx, dy, d] of enden) {
    const [x, y] = p[i];
    b.form(glied(G([[x, y, d], [x + dx * 0.6, y + dy * 0.34, d * 0.8], [x + dx * 0.95, y + dy * 0.75, d * 0.45], [x + dx, y + dy, 1.5]], K)), { f, rund: d, lk, ao: 0.45, aoR: 8, glanz: 0.3 });
    b.haar(G([[x + dx * 0.55, y + dy * 0.34, d * 0.3], [x + dx * 0.9, y + dy * 0.72, d * 0.3], [x + dx, y + dy, 1]], K), HORN_H, HORN_H, { lk, deck: 0.8 });
  }
  b.form(glied(G(p, K)), { f, rund: 17, lk, ao: 0.5, aoR: 10, win: 1.5, glanz: 0.3 });
  b.haar(G(p.map(([x, y, d]) => [x - d * 0.35, y - d * 0.2, d * 0.28]), K), HORN_H, HORN_H, { nk: 0.5, lk, deck: 0.65 });
}

/** Bart aus Moossträhnen und Blättern. */
function bart(b: Fellblatt, K: Abb, weh: number): void {
  const r = zufall(83), w = -weh * 0.016;
  for (let i = 0; i < 54; i++) {
    const u = r(), k = r(), x = mix(-34, 104, u), y = mix(58, 120, r() * (1 - 0.5 * Math.abs(u - 0.55))), l = (74 + 80 * k) * (1 - 0.8 * Math.abs(u - 0.5)), a = w + mix(-0.3, 0.24, u) + (r() - 0.5) * 0.3;
    b.bogenhaar(G([[x, y, 9], [x + Math.sin(a * 0.6) * l * 0.5 + 6 * (k - 0.5), y + l * 0.5, 11], [x + Math.sin(a) * l, y + Math.cos(a) * l, 0.8]], K), mix3(LAUB_D, LAUB, 0.2 + 0.6 * k), mix3(LAUB, LAUB_H, k * 0.8), { nk: 0.7, lk: 0.8 + 0.2 * k });
  }
  for (let i = 0; i < 9; i++) blatt(b, K(mix(-20, 92, r()), 84 + 84 * r()), 1.57 + w * -1 + (r() - 0.5) * 1.2, 34 + 12 * r(), laubton(0.4 + 0.6 * r(), 0.45));
}

/** Der Helm ist etwas größer als sein Kopfkreuz. */
export const HELM = 1.16;
export function kopf(b: Fellblatt, K0: Abb, weh: number): void {
  const K: Abb = (x, y) => K0(x * HELM, y * HELM), m = K(0, 0), f = panzer(m, 34);
  stange(b, K, [[58, -98, 20], [112, -168, 19], [140, -246, 15], [128, -326, 10], [150, -384, 2]], [[1, 84, -34, 13], [2, 74, -66, 11], [3, -44, -56, 9]], 0.62);
  bart(b, K, weh);
  // Helmglocke mit Nackenschirm
  b.form(kurve(F([[88, -92], [40, -132], [-24, -136], [-86, -100], [-112, -36], [-112, 34], [-138, 78, 1], [-70, 92], [-20, 70], [30, 60], [70, 20]], K)), { f, rund: 54, ao: 0.6, win: 1.9, glanz: 0.55 });
  // Visier: läuft vorn zur Schnauze zu
  b.feinform(kurve(F([[2, -74], [60, -84], [106, -62], [134, -18], [158, 26, 1], [126, 62], [76, 86], [18, 74], [-10, 20], [-14, -36]], K)), { f, rund: 36, ao: 0.7, aoR: 14, win: 0.5, glanz: 0.7 }, 0.6);
  b.feinform(kurve(F([[6, -22, 1], [60, -28], [122, -32, 1], [128, -12, 1], [64, -2], [8, 4, 1]], K)), { f: hex('#07050b'), rund: 6, ao: 0, lk: 0.3 }, 0.8);
  b.strich(G([[2, -32, 5], [60, -39, 6], [122, -43, 5]], K), GOLD, { glanz: 1, ao: 0.4, aoR: 5 }).strich(G([[4, 13, 4], [66, 7, 5], [132, -2, 4]], K), GOLD, { glanz: 0.9, ao: 0.4, aoR: 5 });
  b.strich(G([[72, 10, 4], [118, 40, 5], [150, 28, 3]], K), GRUEN_D, { a: 0.7 });
  for (const [x, y] of [[62, 32], [82, 30], [100, 28], [70, 50], [90, 48]]) b.form(glied(G([[x, y, 5], [x + 3, y + 1, 5]], K)), { f: hex('#07050b'), rund: 3, ao: 0 });
  b.form(glied(G([[-8, -14, 17], [-5, -14, 17]], K)), { f: GOLD, rund: 13, ao: 0.6, aoR: 8, glanz: 1.1 });
  const r = zufall(84);
  moos(b, r, (u, v) => K(mix(-96, 50, u), mix(-134, -70, v) + 46 * (1 - u) ** 2), 34, 14);
  // Kranz aus Efeu um die Helmglocke
  for (let i = 0; i < 13; i++) {
    const t = i / 12, k = r();
    blatt(b, K(mix(-108, 84, t), mix(-30, -86, t) - 22 * Math.sin(Math.PI * t)), -1.9 + 1.2 * t + (k - 0.5) * 1.3, 44 + 14 * r(), laubton(0.45 + 0.55 * k, 0.5));
  }
  stange(b, K, [[-30, -112, 24], [-84, -180, 22], [-128, -258, 18], [-118, -346, 12], [-150, -420, 2]], [[1, 62, -66, 15], [1, -84, -22, 13], [2, -92, -58, 12], [3, 56, -70, 10]], 1);
  for (let i = 0; i < 5; i++) blatt(b, K(-52 - i * 17, -142 - i * 30), 1.3 + (i % 2 ? 0.8 : -0.9), 34, laubton(0.5 + 0.1 * i, 0));
}
