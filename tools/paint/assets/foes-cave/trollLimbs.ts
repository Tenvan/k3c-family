// Glieder des Höhlentrolls: Säulenbeine mit Faltenknien, lange Arme, die Faust zum Aufstützen und die Hand am Keulengriff.
import { glatt, glied, hex, kurve, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { faust, type Gliedart } from '../foes/goblinLimbs';
import { F, G, kreuz, neben, strecke, zwischen, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { aufrauen, falte, HAUT, HAUT_D, HAUT_H, HAUT_T, hautstellen, HORN, rauh, warze } from './trollSkin';

const HAND: Gliedart = { haut: [mix3(HAUT, HAUT_H, 0.3), HAUT_D], hell: HAUT_H, haar: [HAUT_T, HAUT_D], dick: 1.12, kralle: HORN };
/** Haut der fernen Glieder: eine Stufe dunkler und kühler, damit sie sich vom Leib lösen. */
const FERN = hex('#566a74');
const FERN_T = hex('#1c272e');

const ton = (o: P2, nah: boolean) => (nah ? rauh(o) : rauh(o, FERN, FERN_T, 90, 0.15));

/** Falte quer über ein Glied bei Anteil t, w = halbe Dicke. */
const quer = (a: P2, b: P2, t: number, w: number, d: number): Gl[] => [[...neben(a, b, t - 0.03, -w), d * 0.6], [...neben(a, b, t + 0.03, 0), d], [...neben(a, b, t - 0.02, w), d * 0.6]];

function fuss(b: Fellblatt, l: Bein, lk: number, nah: boolean): void {
  const d = l.dreh, A = kreuz(l.knoechel, d), Z = kreuz(A(74, 20), d > 0 ? Math.max(0, d - 36) : d), f = rauh(l.knoechel, nah ? HAUT : FERN, FERN_T, 50);
  b.form(kurve(F([[-34, -26], [14, -20], [40, 4], [48, 30], [-40, 30]], Z)), { f, rund: 22, lk, ao: 0.3 });
  b.form(kurve(F([[-104, 50, 1], [-98, -14], [-60, -52], [30, -50], [74, -18], [94, 22], [86, 50, 1]], A)), { f, rund: 32, lk, ao: 0.35, win: 0.4 });
  for (const [x, s] of [[-14, 0.85], [16, 1], [44, 0.9]]) {
    b.form(glied(G([[x - 22, 6, 17 * s], [x, 12, 16 * s]], Z)), { f, rund: 12, lk, ao: 0.4, aoR: 7 });
    b.form(kurve(F([[x + 2, -4], [x + 22 * s, 6], [x + 34 * s, 30, 1], [x + 2, 30], [x - 6, 14]], Z)), { f: HORN, rund: 9, lk: lk * 0.95, ao: 0.4, aoR: 6 });
  }
}

export function bein(b: Fellblatt, l: Bein, lk: number, nah: boolean): void {
  const { huefte: h, knie: k, knoechel: a } = l, f = ton(k, nah), r = zufall(61), w1 = strecke(h, k), w2 = strecke(k, a);
  const saeule = glied([[...h, 122], [...zwischen(h, k, 0.5), 112], [...k, 92], [...zwischen(k, a, 0.5), 78], [a[0] - 6, a[1] - 24, 70]]), c = Math.cos(w1), s = Math.sin(w1);
  // Der Schenkel wächst ohne Kante aus dem Bauch
  b.einblenden(saeule, { f, rund: 56, lk, ao: 0.4, flach: 0.8, win: (_x, y) => (y < k[1] ? w1 : w2) + Math.PI / 2 }, (x, y) => glatt(-70, 60, (x - h[0]) * c + (y - h[1]) * s));
  aufrauen(b, k);
  b.wulst(glied([[...neben(h, k, 0.4, -46), 40], [...neben(h, k, 0.95, -44), 34]]), 0.35, 30, 0.1).wulst(glied([[...neben(k, a, 0, -34), 26], [...neben(k, a, 0.16, -34), 22]]), 0.8, 16, 0.14);
  if (nah) hautstellen(b, r, { n: 15, ort: (u, v) => (u < 0.5 ? neben(h, k, 0.3 + u * 1.3, (v - 0.5) * 150) : neben(k, a, u * 1.7 - 0.8, (v - 0.5) * 100)), quer: w1 + Math.PI / 2, lk });
  fuss(b, l, lk, nah);
  falte(b, quer(k, a, 0.2, 80, 9), 0.9);
  falte(b, quer(k, a, 0.6, 68, 8), 0.8);
  if (nah) for (const [t, v, s] of [[0.3, -30, 10], [0.62, 40, 8], [0.8, -50, 9]]) warze(b, neben(h, k, t, v), s, lk);
}

/** Arm bis zum Handgelenk; der ferne Arm ist dunkler. */
export function arm(b: Fellblatt, a: Arm, lk: number, nah: boolean): void {
  const { schulter: s, ellbogen: e, hand: h } = a, f = ton(e, nah), w1 = strecke(s, e), w2 = strecke(e, h), r = zufall(63);
  b.form(glied([[...s, 118], [...zwischen(s, e, 0.42), 104], [...zwischen(s, e, 0.82), 78], [...e, 74]]), { f, rund: 58, lk, ao: 0.8, aoR: 38, win: w1 + Math.PI / 2, flach: 0.8 });
  aufrauen(b, s);
  b.wulst(glied([[...neben(s, e, 0.05, -24), 58], [...neben(s, e, 0.3, -20), 56]]), 0.35, 36, 0.1).wulst(glied([[...neben(s, e, 0.5, 26), 34], [...neben(s, e, 0.72, 22), 28]]), 0.4, 22, 0.08);
  if (nah) hautstellen(b, r, { n: 13, ort: (u, v) => neben(s, e, 0.08 + u * 0.85, (v - 0.5) * 150), quer: w1 + Math.PI / 2, lk });
  falte(b, quer(s, e, 0.62, 86, 8), 0.8);
  b.form(glied([[...e, 74], [...zwischen(e, h, 0.32), 86], [...zwischen(e, h, 0.72), 66], [...h, 54]]), { f, rund: 60, lk, ao: 0.85, aoR: 26, win: w2 + Math.PI / 2, flach: 0.66 });
  aufrauen(b, e);
  b.wulst(glied([[...neben(e, h, 0.2, -22), 40], [...neben(e, h, 0.55, -16), 30]]), 0.28, 26, 0.12);
  if (nah) hautstellen(b, r, { n: 9, ort: (u, v) => neben(e, h, 0.06 + u * 0.55, (v - 0.5) * 110), quer: w2 + Math.PI / 2, lk });
  falte(b, quer(e, h, 0.08, 74, 8), 0.9);
  if (nah) for (const [t, v, q] of [[0.12, 40, 11], [0.3, -44, 9], [0.44, 16, 8]]) warze(b, neben(s, e, t, v), q, lk);
  stulpe(b, a, lk);
}

/** Lederband mit Zähnen am Handgelenk. */
function stulpe(b: Fellblatt, a: Arm, lk: number): void {
  const q = (t: number, v: number): P2 => neben(a.ellbogen, a.hand, t, v);
  for (const v of [-46, 0, 44]) b.form(kurve([[...q(0.7, v - 11), 1], [...q(0.92, v), 1], [...q(0.7, v + 12), 1]]), { f: HORN, rund: 7, lk, ao: 0.4, aoR: 6 });
  b.form(glied([[...q(0.7, -70), 13], [...q(0.735, 0), 15], [...q(0.7, 70), 13]]), { f: hex('#4a3426'), rund: 11, lk, ao: 0.55, aoR: 9 });
}

/** Faust, auf deren Knöcheln er geht. */
export function stuetzfaust(b: Fellblatt, a: Arm, lk: number): void {
  const w = (strecke(a.ellbogen, a.hand) * 180) / Math.PI - 90, K = kreuz(a.hand, w * 0.45), f = rauh(a.hand, FERN, FERN_T, 50, 0.15);
  b.form(kurve(F([[-68, -50], [12, -66], [74, -34], [90, 26], [46, 62], [-54, 62], [-84, 10]], K)), { f, rund: 28, lk, ao: 0.4 });
  for (let i = 0; i < 4; i++) {
    const x = 68 - i * 36;
    b.form(glied(G([[x, -8, 18], [x + 6, 26, 19], [x - 2, 50, 14]], K)), { f, rund: 13, lk, ao: 0.5, aoR: 8 });
  }
}

export const greifhand = (b: Fellblatt, a: Arm, lk: number, greift: boolean) => faust(b, a.hand, strecke(a.ellbogen, a.hand), HAND, lk, greift);
