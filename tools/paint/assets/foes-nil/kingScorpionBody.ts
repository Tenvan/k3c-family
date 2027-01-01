// Königsskorpion: schwarzer Panzer mit Goldrändern und Lapis, zwei Schweife mit glühendem Stachel, goldene Dornenkrone, schwere Scheren.
import { fbm, glied, heller, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Bein, Gerippe, Glieder, Schere } from '../foes-worlds/scorpionPose';
import { GOLD, GOLD_D, GOLD_H, gold, KARNEOL, LAPIS, TUERKIS } from './tones';

const GLANZ = hex('#5f5a92');
const MITTEL = hex('#282439');
const TIEF = hex('#14101f');
const NACHT = hex('#0a0710');

/** Schwarzes Chitin mit blauviolettem Schimmer; das Muster hängt am Punkt o. */
const chitin = ([ox, oy]: P2, k = 1) => (x: number, y: number): RGB => {
  const n = fbm((x - ox) / 90 + 30, (y - oy) / 60 + 30, 3, 9), z = fbm((x - ox) / 16 + 90, (y - oy) / 70 + 90, 2, 23) - 0.5;
  return heller(n > 0.5 ? mix3(MITTEL, GLANZ, klemme((n - 0.5) * 2)) : mix3(MITTEL, TIEF, klemme((0.5 - n) * 2.6)), k * (1 + 0.35 * z));
};
const rand = (b: Fellblatt, p: Gl[], lk = 1, deck = 0.95) => b.bogenhaar(p, GOLD_H, GOLD, { deck: deck * (lk > 0.8 ? 1 : 0.6), nk: 0.35, glanz: 0.9, lk, fein: 0.7 });

/** Goldener Dorn. */
function dorn(b: Fellblatt, [x, y]: P2, w: number, l: number, q: number, lk: number): void {
  const c = Math.cos(w), s = Math.sin(w);
  b.haar([[x, y, q], [x + c * l * 0.55, y + s * l * 0.55, q * 0.62], [x + c * l, y + s * l, 0.8]], GOLD_D, GOLD_H, { lk, glanz: 0.9 });
}
/** Goldring um ein Glied a → c bei t, halbe Breite v. */
function ring(b: Fellblatt, a: P2, c: P2, t: number, v: number, lk: number, d = 9): void {
  b.form(glied([[...neben(a, c, t, v), d * 0.8], [...neben(a, c, t + 0.05, 0), d], [...neben(a, c, t, -v), d * 0.8]]), { f: gold(5, a), rund: d, lk, ao: 0.5, aoR: 8, glanz: 0.8 });
}

function bein(b: Fellblatt, g: Glieder, nah: boolean, paar: number): void {
  const { huefte: h, knie: k, fuss: f } = g, lk = nah ? 1 : 0.52, hell = nah ? 1.1 : 0.65, d = nah ? 1.1 : 0.92, vor = paar > 2 ? -1 : 1, w1 = strecke(h, k), w2 = strecke(k, f), a = neben(k, f, 0.72, vor * -10), zehe: P2 = [f[0] + vor * 42, f[1] - 4];
  b.form(glied([[...a, 15 * d], [f[0] - vor * 6, f[1] - 16, 12 * d], [...zehe, 3 * d]]), { f: gold(8, f), rund: 9, lk, ao: 0.35, aoR: 8, glanz: 0.7 });
  b.form(glied([[...k, 24 * d], [...neben(k, f, 0.35, vor * -8), 26 * d], [...a, 15 * d]]), { f: chitin(k, hell), rund: 17, lk, ao: 0.5, aoR: 12, glanz: 0.8, win: w2 });
  for (const t of [0.28, 0.5]) dorn(b, neben(k, f, t, vor * -25 * d), w2 - vor * 0.9, 42 * d, 8, lk);
  b.form(glied([[...h, 32 * d], [...neben(h, k, 0.5, vor * -8), 39 * d], [...k, 25 * d]]), { f: chitin(h, hell), rund: 24, lk, ao: 0.65, aoR: 16, glanz: 0.8, win: w1 });
  ring(b, h, k, 0.9, 25 * d, lk, 10);
  if (nah) rand(b, [[...neben(h, k, 0.15, vor * -24), 3], [...neben(h, k, 0.55, vor * -30), 6], [...neben(h, k, 0.85, vor * -20), 3]], lk, 0.7);
  ring(b, k, f, 0.66, 16 * d, lk, 8);
}
function beine(b: Fellblatt, g: Gerippe, seite: 'n' | 'f'): void {
  for (const p of [4, 1, 3, 2]) bein(b, g.bein[`${seite}${p}` as Bein], seite === 'n', p);
}

/** Schweif aus fünf Gliedern, jedes mit Goldkragen und Dorn. */
function schweif(b: Fellblatt, p: P2[], lk: number): void {
  for (let i = 4; i >= 0; i--) {
    const u = p[i], o = p[i + 1], w = strecke(u, o), r = [68, 60, 56, 57, 60][i] * (lk > 0.8 ? 1 : 0.86), q = (t: number, v: number, d: number): Gl => [...neben(u, o, t, v), d];
    b.form(glied([q(-0.06, 0, r * 0.62), q(0.12, 0, r * 0.66)]), { f: NACHT, rund: 14, ao: 0.5, aoR: 12, lk: 0.6 * lk });
    b.form(kurve([neben(u, o, 0, r * 0.62), neben(u, o, 0.32, r * 0.92), neben(u, o, 0.76, r), neben(u, o, 1.02, r * 0.74), neben(u, o, 1.02, -r * 0.74), neben(u, o, 0.76, -r), neben(u, o, 0.32, -r * 0.92), neben(u, o, 0, -r * 0.62)]), { f: chitin(u, lk > 0.8 ? 1.1 : 0.75), rund: 40, lk, ao: 0.7, aoR: 20, glanz: 0.9, win: w });
    b.wulst(glied([q(0.14, r * 0.3, 5), q(0.55, r * 0.4, 9), q(0.94, r * 0.3, 5)]), -1, 10, -0.3);
    ring(b, u, o, 0.88, r * 0.9, lk, 11);
    b.form(glied([q(0.5, -r * 0.1, 13), q(0.58, -r * 0.1, 13)]), { f: i % 2 ? LAPIS : TUERKIS, rund: 11, lk, ao: 0.5, aoR: 6, glanz: 1 });
    dorn(b, neben(u, o, 0.66, -r * 0.9), w - 0.85, 64, 18, lk);
  }
}

/** Giftblase und gebogener Stachel; A: x in Richtung des Schweifs, y nach innen. */
function stachel(b: Fellblatt, A: Abb, lk: number): void {
  b.form(glied(G([[-10, 0, 38], [14, 0, 38]], A)), { f: gold(6, A(0, 0)), rund: 14, ao: 0.5, aoR: 12, lk, glanz: 0.8 });
  b.form(kurve(F([[2, -44], [52, -74], [112, -58], [154, -16], [180, 34], [184, 70, 1], [150, 42], [112, 26], [84, 50], [30, 52], [-4, 30]], A)), { f: (x, y) => mix3(chitin(A(40, 0))(x, y), hex('#a02f8e'), 0.42), rund: 42, lk, ao: 0.6, aoR: 18, glanz: 1, win: 0.5 });
  b.haar(G([[104, -8, 17], [152, 12, 12], [182, 62, 2]], A), GOLD_D, GOLD_H, { nk: 0.7, glanz: 1, lk });
  rand(b, G([[16, -46, 4], [60, -60, 8], [112, -44, 5]], A), lk);
}

/** Schere: wuchtige Hand mit Goldbeschlag und gezähnter Schneide. */
function schere(b: Fellblatt, s: Schere, nah: boolean): void {
  const lk = nah ? 1 : 0.6, k = nah ? 1.1 : 0.72, d = nah ? 1.16 : 1.02, { schulter: a, ellbogen: e, hand: h } = s, A: Abb = (x, y) => {
    const [u, v] = s.A(x * d, y * d);
    return [u, Math.min(-4, v)];
  };
  b.form(glied([[...a, 36 * d], [...zwischen(a, e, 0.5), 42 * d], [...e, 33 * d]]), { f: chitin(a, k), rund: 28, lk, ao: 0.6, aoR: 16, glanz: 0.8, win: strecke(a, e) });
  b.form(glied([[...e, 35 * d], [...zwischen(e, h, 0.55), 46 * d], [...h, 30 * d]]), { f: chitin(e, k), rund: 30, lk, ao: 0.65, aoR: 16, glanz: 0.8, win: strecke(e, h) });
  ring(b, e, h, 0.82, 36 * d, lk, 12);
  const w = (s.auf * 34 * Math.PI) / 180, B: Abb = (x, y) => {
    const u = x - 112, v = y - 34;
    return A(112 + u * Math.cos(w) - v * Math.sin(w), 34 + u * Math.sin(w) + v * Math.cos(w));
  };
  b.form(kurve(F([[92, 20], [130, 18], [190, 30, 0], [252, 16], [288, -8, 1], [262, 38], [206, 68], [138, 72], [96, 58]], B)), { f: chitin(A(60, 60), k * 0.95), rund: 22, lk, ao: 0.6, aoR: 14, glanz: 0.9, win: 0.1 });
  b.form(kurve(F([[-18, -22], [34, -76], [100, -86], [160, -62], [226, -46], [290, -6, 1], [286, 6, 1], [226, -8], [168, 2], [146, 18], [132, 54], [80, 74], [20, 56], [-16, 22]], A)), { f: chitin(A(40, -20), k * 1.05), rund: 46, lk, ao: 0.7, aoR: 20, glanz: 0.9, win: 0.2 });
  for (const x of [176, 204, 232]) b.haar(G([[x, 0, 8], [x + 5, 17, 1]], A), GOLD_H, GOLD, { lk });
  for (const x of [168, 198, 228]) b.haar(G([[x, 30, 8], [x + 4, 12, 1]], B), GOLD_H, GOLD, { lk });
  // Goldspitzen, Zierbogen und Stein
  b.haar(G([[220, -28, 13], [262, -14, 10], [292, -2, 1]], A), GOLD_D, GOLD_H, { nk: 0.7, glanz: 1, lk });
  b.haar(G([[222, 44, 12], [258, 24, 9], [290, -8, 1]], B), GOLD_D, GOLD_H, { nk: 0.7, glanz: 1, lk });
  rand(b, G([[10, -54, 5], [96, -70, 10], [212, -40, 7]], A), lk);
  b.form(glied(G([[22, 30, 8], [64, -6, 10], [40, -34, 8]], A)), { f: gold(9, h), rund: 8, lk, ao: 0.5, aoR: 7, glanz: 0.8 });
  b.form(glied(G([[92, -14, 17], [104, -14, 17]], A)), { f: gold(10, h), rund: 12, lk, ao: 0.5, aoR: 8, glanz: 0.8 });
  b.form(glied(G([[94, -14, 10], [102, -14, 10]], A)), { f: KARNEOL, rund: 9, lk, ao: 0.4, aoR: 5, glanz: 1 });
  for (const [x, y] of [[54, -84], [104, -88], [150, -66]]) dorn(b, A(x, y), -1.3, 36, 11, lk);
}

const ruecken = (t: number) => -66 - 88 * Math.sin(Math.PI * klemme(t * 0.86 + 0.1)) ** 0.8;
const lage = (t: number) => mix(-292, 272, t);

/** Leib: Platten mit breitem Goldrand, auf dem Rücken eine Dornenreihe, in der Mitte eine Zeile Steine. */
function rumpf(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g, N = 7;
  b.form(kurve(F([[-270, 0], [-180, 68], [0, 92], [160, 76], [230, 28], [200, -40], [-240, -50]], K)), { f: chitin(K(0, 60), 0.6), rund: 50, lk: 0.6, ao: 0.4 });
  for (let i = 0; i <= N; i++) {
    const kopf = i === N, t0 = i * 0.098, t1 = kopf ? 1 : t0 + 0.135, x0 = lage(t0), x1 = lage(t1), hoch = 4 * Math.sin(6.283 * (o.ph + i * 0.12)), m = (x0 + x1) / 2;
    const p: Pt[] = kopf ? [[x0 - 6, 44, 1], [x0 - 16, -40], [x0 - 2, ruecken(t0) - 6], [x0 + 60, -138], [x1 - 50, -98], [x1, -36], [x1 - 6, 16], [x1 - 60, 52], [x0 + 50, 64]] : [[x0 - 8, 50, 1], [x0 - 20, -20], [x0 - 4, ruecken(t0) - 6 + hoch], [m, ruecken((t0 + t1) / 2) - 7 + hoch], [x1, ruecken(t1)], [x1 + 8, 54]];
    if (!kopf && i > 0) dorn(b, K(x0 + 12, ruecken(t0) + hoch + 4), -2.0 + (o.neig * Math.PI) / 180, 62, 17, 1);
    b.form(kurve(F(p, K)), { f: chitin(K(0, 0), 0.95 + 0.03 * i), rund: kopf ? 74 : 60, ao: 0.75, aoR: 20, glanz: 0.9, win: 1.5 });
    b.form(glied(G([[x0 - 8, 40, 6], [x0 - 13, -24, 9], [x0 - 1, ruecken(t0) + 4 + hoch, 10]], K)), { f: gold(20 + i, K(0, 0)), rund: 9, ao: 0.5, aoR: 8, glanz: 0.8, nur: true });
    if (!kopf) b.form(glied(G([[m + 2, -40, 10], [m + 10, -40, 10]], K)), { f: [LAPIS, TUERKIS, KARNEOL][i % 3], rund: 9, ao: 0.4, aoR: 6, glanz: 1 });
  }
}

/** Kopfschild mit Maske, Augen und der Krone aus goldenen Dornen. */
function gesicht(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g, m = o.maul, w0 = (o.neig * Math.PI) / 180;
  for (const [y, w] of [[2, 0.2 + 0.5 * m], [-16, -0.1 - 0.3 * m]]) b.form(kurve(F([[232, y - 14], [280, y - 16 + 30 * w], [324, y + 40 * w, 1], [284, y + 16 + 20 * w], [236, y + 16]], K)), { f: gold(12, K(250, 0)), rund: 11, ao: 0.6, aoR: 9, glanz: 0.9 });
  // Krone: fünf hohe Dornen auf einem Reif
  for (const [x, y, w, l, q] of [[64, -130, -2.1, 128, 21], [98, -136, -1.82, 158, 23], [134, -134, -1.55, 172, 24], [170, -126, -1.28, 146, 22], [204, -108, -1.0, 108, 18]]) {
    dorn(b, K(x, y), w + w0, l, q, 1);
    b.strich([[...K(x + Math.cos(w) * 30, y + Math.sin(w) * 30), 5], [...K(x + Math.cos(w) * 56, y + Math.sin(w) * 56), 4]], KARNEOL, { nur: true, ao: 0.2, aoR: 4 });
  }
  b.form(glied(G([[44, -122, 15], [100, -134, 18], [168, -122, 18], [222, -84, 13]], K)), { f: gold(13, K(130, -120)), rund: 15, ao: 0.6, aoR: 10, glanz: 0.9 });
  for (const [x, y, f] of [[76, -129, LAPIS], [118, -133, TUERKIS], [158, -124, LAPIS], [196, -102, TUERKIS]] as [number, number, RGB][]) b.form(glied(G([[x - 3, y, 9], [x + 3, y, 9]], K)), { f, rund: 8, ao: 0.4, aoR: 5, glanz: 1 });
  rand(b, G([[100, -88, 4], [172, -62, 8], [252, -26, 5]], K));
  b.wulst(glied(G([[90, -56, 8], [150, -26, 12], [220, -6, 7]], K)), -0.9, 13, -0.25);
  for (const [x, y, r] of [[190, -92, 14], [246, -42, 9]]) b.form(glied(G([[x - 2, y, r], [x + 3, y, r]], K)), { f: NACHT, rund: 7, ao: 0.3, aoR: 5, glanz: 1 });
}

/** Zweiter Schweif als eigenes Gerippe: steht etwas steiler und schwingt versetzt. */
export type Koenig = Gerippe & { zwei: Gerippe };

export function male(b: Fellblatt, g: Koenig): void {
  beine(b, g, 'f');
  schere(b, g.fern, false);
  stachel(b, g.zwei.stich, 0.62);
  schweif(b, g.zwei.schweif, 0.62);
  stachel(b, g.stich, 1);
  schweif(b, g.schweif, 1);
  rumpf(b, g);
  gesicht(b, g);
  beine(b, g, 'n');
  schere(b, g.nah, true);
}
