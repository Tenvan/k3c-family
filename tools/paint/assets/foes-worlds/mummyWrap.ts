// Was die Mumie trägt: Leinenbinden, die sich um jedes Glied legen, wehende Enden und die Bronzeaxt eines Wächters.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, TAU, type Abb, type P2 } from '../foes/rig';
import { BRONZE, FUGE, GOLD, GOLD_D, LAPIS, LEINEN, LEINEN_D, LEINEN_H } from './tones';

const SCHATTEN = hex('#2a2430');
/** Altes Leinen: vergilbt, stockfleckig, mit feinem Faden. Ferne Glieder liegen eine Stufe dunkler. */
export const leinen = ([ox, oy]: P2, seed: number, lk = 1) => (x: number, y: number): RGB => {
  const n = fbm((x - ox) / 40 + 40, (y - oy) / 26 + 40, 3, seed), m = fbm((x - ox) / 9 + 70, (y - oy) / 60 + 70, 2, seed + 3);
  return mix3(mix3(mix3(LEINEN_H, LEINEN, klemme(n * 1.8 - 0.35)), LEINEN_D, klemme(m * 2 - 1.02)), SCHATTEN, lk > 0.9 ? 0 : 0.3);
};

/** Glied, auf dem die Binden sitzen: Achse a → b, halbe Breite je Lage t. */
export interface Wickel { a: P2; b: P2; breit: (t: number) => number; n: number; seed: number; lk: number; schief?: number; von?: number; bis?: number }
/** Binden vom Ende zum Anfang: jede überdeckt die nächste, darunter bleibt eine dunkle Fuge. */
export function wickel(b: Fellblatt, o: Wickel): void {
  const r = zufall(o.seed), w = strecke(o.a, o.b), von = o.von ?? 0, bis = o.bis ?? 1, L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) * (bis - von), dick = (L / o.n) * 0.66;
  for (let i = o.n - 1; i >= 0; i--) {
    const t = von + ((i + 0.5) / o.n) * (bis - von), v = o.breit(t) * (1 + 0.05 * r()), s = ((o.schief ?? 0.5) * (0.6 + r() * 0.8) * dick * (i % 3 === 1 ? -1 : 1)) / Math.max(1, L / (bis - von)), q = (u: number): P2 => neben(o.a, o.b, t + s * u, v * u);
    // Der Bogen wölbt sich zum Ende hin: So liegt die Binde um das Glied herum
    const bauch = (dick * 0.55) / Math.max(1, L / (bis - von)), m = (u: number): P2 => neben(o.a, o.b, t + s * u + bauch * (1 - u * u), v * u);
    b.form(glied([[...q(-0.96), dick * 0.62], [...m(-0.4), dick], [...m(0.4), dick], [...q(0.96), dick * 0.62]]), { f: leinen(o.a, o.seed + i, o.lk), rund: dick * 0.75, lk: o.lk, ao: 0.62, aoR: 8, win: w + 1.57 });
    b.haar([[...neben(o.a, o.b, t + s * 0.8 + bauch * 1.4, v * 0.8), 1.5], [...neben(o.a, o.b, t + bauch * 2.4, 0), 3], [...neben(o.a, o.b, t - s * 0.8 + bauch * 1.4, -v * 0.8), 1.5]], FUGE, FUGE, { nk: 0.3, deck: 0.55, lk: o.lk });
  }
}

/** Loses Bindenende: hängt an `ort`, weht nach hinten, Welle läuft zur Spitze. `w` in Grad gegen das Lot, + nach hinten. */
export interface Ende { ort: P2; l: number; b: number; w: number; ph: number; seed: number; lk?: number }
export function ende(b: Fellblatt, o: Ende): void {
  const p: Gl[] = [], N = 8;
  let [x, y] = o.ort;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = (o.w * (0.35 + 0.9 * t) * Math.PI) / 180 + 0.5 * t * Math.sin(TAU * (o.ph - t * 0.8 + o.seed * 0.37));
    p.push([x, y, o.b * (1.25 - 0.3 * t) * (0.72 + 0.28 * Math.cos(t * 7 + o.seed))]);
    x -= (Math.sin(w) * o.l) / N;
    y = Math.min(-8, y + (Math.cos(w) * o.l) / N);
  }
  b.form(glied(p, 3), { f: leinen(o.ort, o.seed + 60, o.lk ?? 1), rund: o.b * 0.8, lk: o.lk ?? 1, ao: 0.4, aoR: 9, win: 1.57 });
  const [ax, ay] = p[N - 1], [ex, ey] = p[N], w = Math.atan2(ey - ay, ex - ax);
  for (const d of [-0.25, 0.02, 0.28]) b.haar([[ex, ey, o.b * 0.45], [ex + Math.cos(w + d) * o.b * 1.6, Math.min(-3, ey + Math.sin(w + d) * o.b * 1.6), 0.8]], LEINEN, LEINEN_D, { lk: o.lk });
}

/** Länge des Stiels hinter der führenden Hand und halbe Spannweite des Blatts (wie bei der Hacke, damit die Schläge sitzen). */
const KNAUF = 86;
/** Wächteraxt: Mondblatt vorn, Bronzeschnabel hinten. w = Richtung des Stiels von der Hand zum Blatt (0 hängt, 90 vorn, 180 hoch), l = Abstand der Hand vom Blatt. */
export function axt(b: Fellblatt, hand: P2, w: number, l: number, lk = 1): void {
  const K = kreuz(hand, 180 - w), win = ((90 - w) * Math.PI) / 180, holz = (x: number, y: number): RGB => {
    const [u, v] = kreuz([0, 0], w - 180)(x - hand[0], y - hand[1]);
    return mix3(hex('#7a4326'), hex('#30190f'), klemme(fbm(u / 6 + 20, v / 90 + 20, 3, 4) * 2 - 0.6));
  };
  b.feinform(glied(G([[0, KNAUF, 14], [0, 0, 13], [0, -l * 0.5, 13], [0, -l - 44, 15]], K)), { f: holz, rund: 11, lk, ao: 0.5, aoR: 9, win, glanz: 0.2 }, 0.55);
  for (const y of [KNAUF - 4, 40, -l * 0.34, -l * 0.66]) b.form(glied(G([[0, y - 8, 17], [0, y + 8, 17]], K)), { f: GOLD, rund: 12, lk, ao: 0.5, aoR: 7, glanz: 0.6 });
  blatt(b, (x, y) => K(x, y - l), lk, win);
}

function blatt(b: Fellblatt, B: Abb, lk: number, win: number): void {
  const m = B(0, 0), f = (x: number, y: number): RGB => mix3(hex('#d99a4c'), hex('#7a4a22'), klemme(fbm((x - m[0]) / 26 + 40, (y - m[1]) / 26 + 40, 3, 15) * 1.8 - 0.5));
  // Schnabel am Rücken, darauf liegt die Axt, wenn sie nachschleift
  b.feinform(kurve(F([[-172, 58, 1], [-126, 2], [-60, -28], [0, -34], [0, 34], [-50, 24], [-116, 38]], B)), { f, rund: 15, lk, glanz: 0.6, ao: 0.6, aoR: 10, win: win + 1.57 }, 0.7);
  b.feinform(kurve(F([[0, -40], [58, -52], [104, -116], [142, -150, 1], [190, -60], [198, 20], [176, 92], [128, 132, 1], [96, 84], [52, 42], [0, 40]], B)), { f, rund: 22, lk, glanz: 0.7, ao: 0.6, aoR: 12, win: win + 0.4 }, 0.7);
  // Zwei Durchbrüche, dazwischen der Steg und blanke Schneide
  for (const s of [-1, 1]) b.feinform(kurve(F([[70, 12 * s], [112, 14 * s, 1], [134, 20 * s], [122, 62 * s], [100, 66 * s], [76, 34 * s]], B)), { f: hex('#231410'), rund: 8, lk: lk * 0.5, ao: 0 }, 0.8);
  b.haar(G([[140, -142, 3], [180, -58, 9], [188, 18, 10], [168, 86, 8], [130, 126, 2]], B), hex('#ffe6a8'), hex('#f0c878'), { nk: 0.7, glanz: 0.9, lk, fein: 0.7 });
  b.strich(G([[-158, 46, 2], [-112, 0, 5], [-50, -22, 5], [40, -40, 4]], B), hex('#ffe0a0'), { lk, a: 0.85, glanz: 0.8 });
  b.form(glied(G([[-4, -26, 21], [-4, 26, 21]], B)), { f: GOLD, rund: 14, lk, ao: 0.6, aoR: 8, glanz: 0.6 });
  b.form(glied(G([[-4, -4, 10], [-4, 4, 10]], B)), { f: LAPIS, rund: 8, lk, ao: 0.5, aoR: 5, glanz: 0.8 });
}

/** Goldenes Band mit Lapis: Reif um ein Glied an der Lage t. */
export function reif(b: Fellblatt, a: P2, c: P2, t: number, v: number, lk: number): void {
  b.form(glied([[...neben(a, c, t, v), 10], [...neben(a, c, t + 0.03, 0), 13], [...neben(a, c, t, -v), 10]]), { f: mix3(GOLD, BRONZE, lk > 0.9 ? 0 : 0.6), rund: 10, lk, ao: 0.5, aoR: 7, glanz: 0.6 });
  b.form(glied([[...neben(a, c, t + 0.03, -v * 0.2), 7], [...neben(a, c, t + 0.03, v * 0.1), 7]]), { f: LAPIS, rund: 6, lk, ao: 0.4, aoR: 4, glanz: 0.6 });
}
export const goldton = (seed: number, o: P2) => (x: number, y: number): RGB => mix3(GOLD, GOLD_D, klemme(fbm((x - o[0]) / 30 + 40, (y - o[1]) / 22 + 40, 3, seed) * 1.7 - 0.5));
export const zeile = (von: number, bis: number, n: number) => Array.from({ length: n }, (_v, i) => mix(von, bis, i / (n - 1)));
