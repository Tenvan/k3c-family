// Köpfe der Schattenkrieger: vermummt bis auf den Augenschlitz; der Meister trägt dazu Dämonenmaske (Menpo), Hörner und eine zweite Lage Tuch.
import { glied, hex, kurve, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { stoff } from '../foes/tones';
import { GOLD, GOLD_H, HOHL, lack, LACK_D, ROT, ROT_D, ROT_H, tuch } from './tones';

export const AUGEN = [{ u: 50, v: -14, l: 18 }, { u: 92, v: -15, l: 12 }];
export const SCHATTEN = hex('#4b3f66');
export const SCHATTEN_D = hex('#100c18');
export const SCHATTEN_H = hex('#8a78b8');

/** Kapuze aus gewickeltem Tuch, dazwischen der Augenschlitz. */
function kapuze(b: Fellblatt, K: Abb): void {
  const f = tuch(SCHATTEN, SCHATTEN_D, 31, K(0, 0));
  b.form(glied(G([[-30, 104, 54], [6, 50, 56]], K)), { f, rund: 30, ao: 0.4, lk: 0.8 });
  b.feinform(kurve(F([[-82, -20], [-66, -84], [-6, -116], [60, -102], [98, -60], [106, -14], [112, 26], [92, 74], [36, 92], [-40, 70], [-78, 30]], K)), { f, rund: 48, ao: 0.5, win: 1.1 }, 0.85);
  // Haut im Schlitz liegt im Schatten
  b.feinform(kurve(F([[8, -28], [50, -42], [106, -38], [112, -12], [104, 2], [52, 4], [14, -4]], K)), { f: stoff(hex('#6a4a4c'), HOHL, 20, 3, K(0, 0)), rund: 9, ao: 0.6, aoR: 8, lk: 0.5 });
  for (const [x0, y0, x1, y1, s] of [[-64, -60, 92, -66, 0.8], [-76, -34, 30, -48, -0.9], [-70, 34, 100, 18, 0.9], [-50, 58, 90, 52, -0.9]]) b.wulst(glied(G([[x0, y0, 6], [(x0 + x1) / 2, (y0 + y1) / 2 - 8 * Math.sign(s), 9], [x1, y1, 5]], K)), s, 9, s < 0 ? -0.26 : 0.16);
  b.haar(G([[6, 6, 2], [56, 10, 4], [108, 6, 2]], K), SCHATTEN_H, undefined, { nk: 0.5 });
}

/** Stirnband des Kriegers: rotes Tuch, Knoten am Hinterkopf. */
function stirnband(b: Fellblatt, K: Abb): void {
  b.form(glied(G([[-76, -44, 11], [0, -64, 14], [72, -64, 14], [102, -52, 10]], K)), { f: tuch(ROT, ROT_D, 4, K(0, 0)), rund: 10, ao: 0.6, aoR: 8 });
  b.feinform(kurve(F([[50, -80, 1], [96, -76, 1], [98, -50, 1], [52, -52, 1]], K)), { f: hex('#6b6478'), rund: 6, ao: 0.5, aoR: 5, glanz: 1.2 });
}

/** Eisenhut mit zwei gebogenen Hörnern. */
function hoerner(b: Fellblatt, K: Abb): void {
  const horn = (p: Gl[], lk: number) => {
    b.haar(G(p, K), mix3(GOLD, LACK_D, 0.35), GOLD_H, { n: [0.1, -0.4], lk, glanz: 1, fein: 0.5 });
  };
  horn([[70, -98, 15], [116, -144, 14], [128, -206, 9], [104, -258, 1]], 0.6);
  b.feinform(kurve(F([[-92, -34], [-76, -92], [-10, -128], [62, -116], [112, -66], [118, -44, 1], [30, -62], [-60, -34], [-104, 20, 1]], K)), { f: lack(hex('#3c2f52'), LACK_D, 7, K(0, 0)), rund: 30, ao: 0.6, win: 1.2, glanz: 0.9 });
  b.strich(G([[-98, 2, 4], [-60, -38, 5], [30, -65, 5], [114, -46, 4]], K), GOLD, { glanz: 0.9 });
  horn([[20, -106, 19], [52, -166, 18], [46, -236, 12], [4, -288, 1]], 1);
}

/** Menpo: rote Lackmaske mit Hakennase, Falten, goldenen Zähnen und Hauern. */
function menpo(b: Fellblatt, K: Abb): void {
  const f = lack(ROT, ROT_D, 12, K(0, 0));
  b.feinform(kurve(F([[-34, 4], [30, 6], [92, -2], [134, 20, 1], [122, 38], [128, 74], [100, 110], [52, 118], [-6, 92], [-36, 46]], K)), { f, rund: 26, ao: 0.6, win: 0.9, glanz: 1 }, 0.8);
  b.wulst(glied(G([[20, 20, 7], [70, 28, 11], [110, 20, 6]], K)), 1, 10, 0.2).wulst(glied(G([[10, 40, 7], [44, 60, 10], [52, 92, 7]], K)), 1, 10, 0.16).wulst(glied(G([[30, 34, 5], [66, 48, 7], [70, 84, 5]], K)), -1, 8, -0.3);
  b.feinform(kurve(F([[72, 56], [124, 46], [126, 70], [112, 84], [80, 84]], K)), { f: HOHL, rund: 7, ao: 0.4, lk: 0.5 });
  for (let i = 0; i < 5; i++) b.haar(G([[78 + i * 10, 56 - i * 2, 4.5], [79 + i * 10, 67 - i * 2, 2]], K), GOLD_H, GOLD, { fein: 0.7, glanz: 0.9 });
  for (const [x, y] of [[80, 86], [116, 80]]) b.haar(G([[x, y, 7], [x + 5, y - 20, 5], [x + 2, y - 36, 0.8]], K), hex('#fff3d2'), undefined, { fein: 0.7, glanz: 0.9 });
  const r = zufall(6);
  for (let i = 0; i < 14; i++) b.haar(G([[40 + i * 5, 110 - Math.abs(i - 7) * 1.5, 6], [36 + i * 5, 140, 6], [18 + i * 4 + r() * 12, 176 + r() * 24, 1]], K), hex('#d8d0e4'), hex('#8a7ca6'), { nk: 0.7 });
  b.haar(G([[-30, 6, 3], [40, 8, 4], [96, 0, 3]], K), ROT_H, undefined, { glanz: 1 });
}

export function kopf(b: Fellblatt, K: Abb, meister: boolean): void {
  kapuze(b, K);
  if (!meister) return stirnband(b, K);
  menpo(b, K);
  hoerner(b, K);
}
