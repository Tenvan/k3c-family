// Grobe Keule mit Eisendornen. Ursprung an der greifenden Hand, w = Winkel des Schafts (0 hängt, 90 vorn, 180 hoch).
import { fbm, glatt, glied, hex, klemme, kurve, mix3, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, richtung, type Abb, type P2 } from './rig';
import { EISEN, HOLZ, HOLZ_D, LEDER } from './tones';

const ROST = hex('#6d4a3a');
/** Abstand von der Hand bis zum dicken Ende. */
export const KEULE = 700;

/** Dorn im Keulenkreuz: Lage, Richtung, Länge, halbe Breite. */
function dorn(b: Fellblatt, K: Abb, [x, y, a, l]: number[], br: number, lk: number): void {
  const p = richtung(a, 1), n: P2 = [-p[1] * br, p[0] * br], bauch = 0.45;
  b.form(kurve(F([[x + n[0], y + n[1], 1], [x + p[0] * l * 0.5 + n[0] * bauch, y + p[1] * l * 0.5 + n[1] * bauch], [x + p[0] * l, y + p[1] * l, 1], [x + p[0] * l * 0.5 - n[0] * bauch, y + p[1] * l * 0.5 - n[1] * bauch], [x - n[0], y - n[1], 1]], K)), { f: EISEN, rund: br * 0.7, lk, glanz: 1.4, ao: 0.3, aoR: 7, win: ((90 - a) * Math.PI) / 180 });
}

/** Maserung entlang des Schafts. */
function maserung([hx, hy]: P2, w: number): (x: number, y: number) => RGB {
  const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180);
  return (x, y) => {
    const l = (x - hx) * s + (y - hy) * c, q = (x - hx) * c - (y - hy) * s;
    return mix3(HOLZ, HOLZ_D, klemme(fbm(q / 13 + 50, l / 120 + 50, 3, 6) * 1.7 - 0.45 + glatt(560, 690, l) * 0.3));
  };
}

function eisenband(b: Fellblatt, K: Abb, y: number, q: number, w: number, lk: number): void {
  b.form(kurve(F([[-q - 3, y - 19, 1], [0, y - 9], [q + 3, y - 19, 1], [q + 5, y + 17, 1], [0, y + 29], [-q - 5, y + 17, 1]], K)), { f: (X, Y) => mix3(hex('#4f545e'), ROST, klemme(fbm(X / 20 + 30, Y / 20 + 30, 3, 9) * 2 - 0.7)), rund: 7, lk, glanz: 0.7, ao: 0.6, aoR: 11, win: ((180 - w) * Math.PI) / 180 });
  b.strich(G([[-q, y - 15, 3.6], [0, y - 5, 4], [q, y - 15, 3.6]], K), hex('#9aa2ae'), { lk, glanz: 1 });
}

export function keule(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = kreuz(hand, 180 - w);
  for (const d of [[-60, -470, 248, 78], [58, -430, 112, 78], [-64, -590, 262, 82], [62, -556, 98, 82], [-34, -664, 212, 70], [40, -660, 146, 72]]) dorn(b, K, d, 21, lk * 0.9);
  const umriss: P2[] = [[-22, 96], [22, 98], [27, 74], [21, 20], [25, -90], [38, -210], [60, -330], [84, -440], [92, -560], [76, -660], [30, -704], [-26, -700], [-74, -650], [-88, -550], [-76, -430], [-56, -320], [-36, -200], [-25, -80], [-21, 20], [-28, 74]];
  b.form(kurve(F(umriss, K)), { f: maserung(hand, w), rund: 46, lk, ao: 0.45, win: ((90 - w) * Math.PI) / 180 });
  for (const [x, y, u] of [[-30, -300, 26], [36, -512, 30], [-42, -604, 24], [14, -388, 20]]) b.wulst(glied(G([[x, y - 8, u], [x + 4, y + 14, u * 0.8]], K)), 0.75, 16, 0.1);
  eisenband(b, K, -368, 67, w, lk);
  eisenband(b, K, -636, 83, w, lk);
  b.form(kurve(F([[-44, -694], [0, -716], [46, -696], [40, -676], [0, -668], [-40, -676]], K)), { f: mix3(HOLZ, hex('#a98a64'), 0.35), rund: 12, lk: lk * 0.9, ao: 0.35, aoR: 8 });
  for (const y of [-52, -4, 40]) b.strich(G([[-26, y - 12, 8], [0, y, 9], [26, y + 12, 8]], K), LEDER, { lk });
  for (const d of [[22, -470, 128, 54], [-22, -540, 236, 54], [26, -590, 120, 46]]) dorn(b, K, d, 23, lk);
}
