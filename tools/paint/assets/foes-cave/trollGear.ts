// Was der Höhlentroll bei sich hat: Keule aus einem Tropfstein, Fellschurz mit Schädel am Gurt.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { schnalle } from '../foes/goblinBody';
import { F, G, kreuz, richtung, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { stoff } from '../foes/tones';
import { zapfen } from './trollSkin';

const FELL = hex('#6b533c');
const FELL_D = hex('#2e2620');
const LEDER = hex('#3f2c20');
/** Abstand von der Hand bis zum dicken Ende. */
export const KEULE = 560;

/** Kalk der Keule: hell und warm gegen die graue Haut, an der Spitze fast weiß. */
const KALK = hex('#cdbf9c');
const KALK_D = hex('#857558');
const KALK_H = hex('#f7f0dc');
const KALK_TON: [RGB, RGB] = [KALK_H, KALK_D];
const RINNE = hex('#4e4232');

/** Halbe Dicke der Keule bei Anteil t: schlanker Griff, dicker Kopf, mit jedem Wachstumsring ein Wulst. */
const dicke = (t: number) => 27 + 66 * klemme((t - 0.2) / 0.7) ** 0.9 * (1 + 0.08 * Math.sin(t * 48)) - 36 * klemme((t - 0.88) / 0.12) ** 2;

/** Keule aus Tropfstein; w = Winkel des Schafts (0 hängt, 90 vorn, 180 hoch). */
export function keule(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = kreuz(hand, 180 - w), an = (t: number): P2 => [15 * Math.sin(t * 3.1 + 0.6), mix(96, -KEULE, t)], win = ((90 - w) * Math.PI) / 180, c = Math.cos(win), s = Math.sin(win);
  // Der Ton hängt an der Keule: u läuft vom Griff zur Spitze, v quer dazu
  const f = (x: number, y: number) => {
    const u = (x - hand[0]) * c + (y - hand[1]) * s, v = -(x - hand[0]) * s + (y - hand[1]) * c, n = fbm(u / 46 + 50, v / 20 + 50, 3, 6);
    return mix3(mix3(KALK, KALK_D, klemme(n * 1.7 - 0.45)), KALK_H, klemme((u - 250) / 230) * 0.85);
  };
  const dorn = (t: number, a: number, l: number, dick: number) => {
    const [x, y] = an(t), d = richtung(a, 1), q = dicke(t) * 0.6;
    zapfen(b, K(x + d[0] * q, y + d[1] * q), K(x + d[0] * (q + l), y + d[1] * (q + l)), dick, lk * 0.95, KALK_TON);
  };
  for (const [t, a, l] of [[0.66, 248, 70], [0.8, 112, 78], [0.93, 214, 74], [0.95, 146, 66]]) dorn(t, a, l, 24);
  b.form(glied(Array.from({ length: 17 }, (_v, i) => [...K(...an(i / 16)), dicke(i / 16)] as Gl), 5), { f, rund: 46, lk, ao: 0.6, aoR: 20, win: win + Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    const t = 0.38 + i * 0.105, [x, y] = an(t), q = dicke(t) * 0.97, ring = (dy: number, dick: number): Gl[] => G([[x - q, y + dy, dick * 0.6], [x - q * 0.3, y + dy + 15, dick], [x + q * 0.4, y + dy + 14, dick], [x + q, y + dy, dick * 0.6]], K);
    b.strich(ring(0, 6), RINNE, { lk, a: 0.8, nur: true }).wulst(glied(ring(-15, 10)), 1, 9, 0.16);
  }
  for (const [t, a, l] of [[0.74, 200, 56], [0.88, 170, 50]]) {
    const [x, y] = an(t), d = richtung(a, 1);
    zapfen(b, K(x + d[0] * 8, y), K(x + d[0] * l * 1.6 + 14, y - 30 + d[1] * 14), 20, lk, KALK_TON);
  }
  for (let i = 0; i < 9; i++) {
    const y = -128 + i * 25;
    b.strich(G([[-31, y - 11, 11], [0, y, 13], [31, y + 11, 11]], K), i % 2 ? LEDER : mix3(LEDER, FELL_D, 0.55), { lk, ao: 0.5, aoR: 6 });
  }
}
/** Fellschurz: Bahn mit Zotteln, Gurt, Schädel. P = Beckenkreuz, schw = Schwung in Grad. */
export function schurz(b: Fellblatt, P: Abb, schw: number, dreh: number): void {
  const zieh = Math.tan((schw * Math.PI) / 180) * 130, U: Abb = (x, y) => P(x + zieh * klemme(y / 150) ** 1.4, y), r = zufall(68);
  b.form(kurve(F([[-216, -18], [-100, 56], [60, 66], [200, 10], [206, 80], [170, 120], [60, 140], [-60, 136], [-170, 110], [-214, 60]], U)), { f: stoff(FELL, FELL_D, 40, 8, P(0, 0)), rund: 40, win: 1.5, ao: 0.55 });
  for (let q = 0; q < 3; q++) for (let i = 0; i < 16; i++) {
    const x = mix(-208, 200, (i + r()) / 16), bogen = 66 - (Math.abs(x + 10) / 205) ** 2 * 70, k = r();
    zottel(b, { ort: U(x, bogen + 4 + q * 30 + r() * 14), w: -schw * 1.1 + x * 0.05 + (r() - 0.5) * 22, l: 56 + r() * 52, b: 16, f: mix3(FELL_D, mix3(FELL, hex('#a88c66'), r() * 0.6), 0.15 + 0.8 * k), lk: 0.74 + 0.12 * q, bieg: -schw * 0.6 });
  }
  b.form(glied(G([[-222, -22, 17], [-100, 50, 19], [60, 60, 20], [206, 4, 17]], P)), { f: (x, y) => mix3(LEDER, hex('#6b4a34'), klemme(fbm(x / 20 + 90, y / 20 + 90, 2, 9) * 1.6 - 0.5)), rund: 14, ao: 0.6, aoR: 12 });
  const S = kreuz(P(60, 76), dreh + schw * 0.5);
  schnalle(b, (x, y) => S(x * 0.86, y * 0.86));
  for (const [x, l] of [[-46, 44], [130, 40]]) {
    b.haar([[...P(x, 48), 5], [...U(x, 84), 4]], LEDER);
    b.form(kurve(F([[x - 11, 80, 1], [x + 12, 80, 1], [x + 3, 82 + l, 1]], U)), { f: hex('#d8cfae'), rund: 8, ao: 0.5, aoR: 6 });
  }
}
