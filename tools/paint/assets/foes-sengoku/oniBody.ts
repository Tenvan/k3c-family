// Oni: roter Riese aus Muskeln und Bauch, Schurz aus Tigerfell, Gebetskette aus dicken Perlen und die stachelbesetzte Eisenkeule (Kanabo). Einheiten: Scheitel rund 1000, Hornspitzen 1180.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { stoff, type Farbe } from '../foes/tones';
import { HAUT, HAUT_D, kopf } from './oniHead';
import { ELFENBEIN, ELFENBEIN_D, fern, GOLD, LACK_D, STAHL_H, STROH, STROH_D, tuch } from './tones';

export const MASS: Mass = { bein: [222, 212], arm: [262, 246], rumpf: 244, schulterN: [-112, -104], schulterF: [124, -96], huefteN: [-70, 10], huefteF: [86, 4], knoechel: 56, ballen: 96, ferse: 76 };
export type Onigerippe = Gerippe<Waffenhaltung>;
/** Eisenkeule: Abstand von der Hand bis zum dicken Ende. */
export const KEULE = 570;

const EISEN = hex('#5c6070');
const EISEN_D = hex('#1c1d28');
const haut = (o: P2, lk: number, seed: number): Farbe => stoff(fern(HAUT, lk), fern(HAUT_D, lk), 46, seed, o);
const ring = (b: Fellblatt, p: Gl[], lk: number) => {
  b.form(glied(p), { f: mix3(EISEN, EISEN_D, lk > 0.8 ? 0.15 : 0.5), rund: 14, lk, ao: 0.6, aoR: 12, glanz: 1 });
  for (const [x, y] of p) b.form(glied([[x - 1, y, 8], [x + 1, y, 8]]), { f: fern(GOLD, lk), rund: 7, lk, ao: 0.5, aoR: 5, glanz: 1.1 });
};

function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, A = kreuz(a, l.dreh), q = (t: number, v: number) => neben(k, a, t, v), o = strecke(h, k), n = strecke(k, a);
  b.form(kurve(F([[-58, -28], [20, -40], [70, -4], [118, 14], [134, 36], [126, 56], [-54, 56], [-76, 34]], A)), { f: haut(a, lk, seed), rund: 30, lk, ao: 0.4, win: 0.4 });
  for (let i = 0; i < 3; i++) {
    const x = 78 + i * 22, y = 34 + (i % 2) * 5;
    b.form(glied(G([[x, y - 2, 17], [x + 18, y + 6, 14]], A)), { f: haut(a, lk, seed), rund: 13, lk, ao: 0.5, aoR: 7 });
    b.haar(G([[x + 24, y + 4, 11], [x + 40, y + 14, 1]], A), fern(ELFENBEIN_D, lk), fern(ELFENBEIN, lk), { lk, glanz: 0.8, fein: 0.5 });
  }
  b.form(glied([[...q(-0.04, 0), 78], [...q(0.3, 8), 84], [...q(0.7, 2), 58], [...a, 50]]), { f: haut(k, lk, seed), rund: 50, lk, ao: 0.5, win: n, glanz: 0.3 });
  b.wulst(glied([[...q(0.06, 30), 16], [...q(0.3, 38), 22], [...q(0.58, 20), 12]]), 1, 24, 0.16).wulst(glied([[...q(0.1, -36), 8], [...q(0.7, -26), 9]]), 0.8, 12, 0.14);
  b.form(glied([[...h, 128], [...zwischen(h, k, 0.5), 118], [...zwischen(h, k, 0.9), 88], [...k, 76]]), { f: haut(h, lk, seed + 1), rund: 70, lk, ao: 0.55, win: o, glanz: 0.3 });
  b.wulst(glied([[...neben(h, k, 0.3, -48), 22], [...neben(h, k, 0.8, -30), 18]]), 0.9, 26, 0.14).wulst(glied([[...neben(h, k, 0.3, 4), 9], [...neben(h, k, 0.86, 8), 11]]), -0.9, 14, -0.24);
  b.wulst(glied([[k[0] - 20, k[1] - 4, 20], [k[0] + 18, k[1] - 2, 22]]), 0.9, 20, 0.14);
  ring(b, [[...q(0.84, 56), 15], [...q(0.88, 0), 18], [...q(0.84, -56), 15]], lk);
}

/** Pranke mit Krallen; `greift` schließt sie um den Griff. */
function pranke(b: Fellblatt, h: P2, w: number, lk: number, greift: boolean): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = haut(h, lk, 3);
  b.form(kurve(F([[-44, -38], [6, -52], [52, -42], [64, 0], [52, 42], [0, 50], [-44, 36]], A)), { f, rund: 30, lk, ao: 0.5, win: w + 1.4 });
  for (let i = 0; i < 4; i++) {
    const v = -42 + i * 27, z: Gl[] = greift ? [[34, v, 17], [72, v - 2, 17], [80, v + 16, 14], [50, v + 24, 11]] : [[40, v, 17], [78, v * 1.25 - 6, 15], [104, v * 1.4 + 8, 12]];
    b.form(glied(G(z, A)), { f, rund: 13, lk, ao: 0.55, aoR: 8, win: w });
    if (!greift) b.haar(G([[104, v * 1.4 + 6, 10], [124, v * 1.45 + 20, 7], [132, v * 1.45 + 42, 1]], A), fern(ELFENBEIN_D, lk), fern(ELFENBEIN, lk), { lk, glanz: 0.9, fein: 0.5 });
  }
  b.form(glied(G(greift ? [[-10, -46, 17], [40, -58, 16], [70, -32, 11]] : [[-10, -44, 17], [30, -74, 15], [58, -72, 11]], A)), { f, rund: 14, lk, ao: 0.5, aoR: 8, win: w });
}

function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, q = (t: number, v: number) => neben(e, h, t, v), p = (t: number, v: number) => neben(s, e, t, v), o = strecke(s, e), n = strecke(e, h);
  b.form(glied([[...e, 66], [...q(0.25, 6), 78], [...q(0.65, 0), 62], [...h, 44]]), { f: haut(e, lk, seed), rund: 46, lk, ao: 0.5, win: n, glanz: 0.3 });
  b.wulst(glied([[...q(0.05, 30), 16], [...q(0.3, 36), 20], [...q(0.6, 20), 11]]), 1, 22, 0.16).wulst(glied([[...q(0.1, -12), 7], [...q(0.6, -8), 9]]), -0.8, 12, -0.22);
  b.form(glied([[...s, 110], [...p(0.34, 2), 100], [...p(0.7, -2), 88], [...e, 68]]), { f: haut(s, lk, seed + 1), rund: 62, lk, ao: 0.55, win: o, glanz: 0.3 });
  b.wulst(glied([[...p(-0.05, 14), 40], [...p(0.22, 20), 30]]), 0.9, 40, 0.14).wulst(glied([[...p(0.36, 54), 9], [...p(0.34, 0), 12], [...p(0.4, -52), 9]]), -1, 15, -0.26).wulst(glied([[...p(0.52, -30), 20], [...p(0.8, -24), 17]]), 1, 24, 0.16);
  ring(b, [[...q(0.68, 66), 15], [...q(0.72, 0), 19], [...q(0.68, -66), 15]], lk);
  ring(b, [[...q(0.86, 52), 13], [...q(0.9, 0), 16], [...q(0.86, -52), 13]], lk);
}

/** Kanabo: achtkantiger Eisenstab, zum Ende hin dick, mit Reihen kurzer Stacheln. */
function kanabo(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = kreuz(hand, 180 - w), win = ((90 - w) * Math.PI) / 180, y = (t: number) => mix(120, -KEULE, t), d = (t: number) => 21 + 54 * glatt(0.26, 0.86, t), r = zufall(5);
  const dorn = (t: number, v: number, l: number) => {
    const x = v * d(t) * 0.94;
    b.form(kurve(F([[x - 15 * (1 - Math.abs(v) * 0.6), y(t) + 15, 1], [x + v * l + (Math.abs(v) < 0.5 ? 2 : 0), y(t), 1], [x + 15 * (1 - Math.abs(v) * 0.6), y(t) - 15, 1], [x, y(t) + (Math.abs(v) < 0.5 ? 17 : 0)]], K)), { f: mix3(EISEN, STAHL_H, 0.35), rund: 9, lk, ao: 0.6, aoR: 7, glanz: 1.3 });
  };
  for (const t of [0.5, 0.62, 0.74, 0.86, 0.96]) for (const v of [-1, 1]) dorn(t, v, 34);
  b.form(kurve(F([0, 0.2, 0.4, 0.6, 0.8, 0.97, 1].flatMap((t): Pt[] => [[-d(t) * (t === 1 ? 0.8 : 1), y(t), t === 1 || t === 0 ? 1 : 0]]).concat([1, 0.97, 0.8, 0.6, 0.4, 0.2, 0].map((t): Pt => [d(t) * (t === 1 ? 0.8 : 1), y(t), t === 1 || t === 0 ? 1 : 0])), K)), { f: (x, v) => mix3(mix3(EISEN, EISEN_D, klemme(fbm((x - hand[0]) / 40 + 40, (v - hand[1]) / 40 + 40, 3, 4) * 1.5 - 0.4)), hex('#7a4a34'), klemme(fbm((x - hand[0]) / 22 + 90, (v - hand[1]) / 22 + 90, 2, 9) * 3 - 1.9) * 0.6), rund: 34, lk, ao: 0.6, aoR: 18, win: win + 1.57, glanz: 1 });
  for (const v of [-0.42, 0.4]) b.strich(G([[v * d(0.3), y(0.3), 3], [v * d(0.6), y(0.6), 4.5], [v * d(0.98), y(0.98), 4.5]], K), v < 0 ? STAHL_H : EISEN_D, { lk, a: 0.6, glanz: 1 });
  for (const t of [0.34, 0.99]) b.strich(G([[-d(t) - 2, y(t) + 8, 8], [0, y(t) + 14, 9], [d(t) + 2, y(t) + 8, 8]], K), GOLD, { lk, glanz: 1, ao: 0.5, aoR: 7 });
  for (const [i, t] of [0.48, 0.58, 0.68, 0.78, 0.88].entries()) for (const v of i % 2 ? [-0.5, 0.45] : [0, -0.86, 0.84].slice(0, 1)) dorn(t, v, 6);
  for (let i = 0; i < 8; i++) b.strich(G([[-25, 104 - i * 24 + 9, 10], [25, 104 - i * 24 - 9, 10]], K), i % 2 ? hex('#a82e34') : mix3(hex('#a82e34'), LACK_D, 0.5), { lk, ao: 0.5, aoR: 6 });
  b.form(glied(G([[-4, 128 + r() * 2, 26], [4, 128, 26]], K)), { f: GOLD, rund: 20, lk, ao: 0.5, glanz: 1.1 });
}

/** Mächtiger Rumpf: Nacken, Brustmuskeln, Kugelbauch. */
function rumpf(b: Fellblatt, g: Onigerippe): void {
  const { brust: B, becken: P } = g, f = haut(B(0, 0), 1, 11);
  b.form(kurve([...F([[40, -176], [130, -150], [180, -60], [188, 40]], B), ...F([[184, -120], [176, -20], [110, 56], [-90, 56], [-152, -10], [-160, -120]], P), ...F([[-176, 30], [-172, -80], [-120, -160], [-40, -186]], B)]), { f, rund: 120, ao: 0.55, win: 1.3, glanz: 0.3 });
  b.wulst(glied(G([[16, -70, 46], [70, -46, 44]], B)), 1, 46, 0.16).wulst(glied(G([[136, -62, 34], [158, -40, 28]], B)), 1, 34, 0.14);
  b.wulst(glied(G([[-40, -6, 10], [50, 14, 13], [104, -8, 10]], B)), -1, 16, -0.28).wulst(glied(G([[104, -120, 7], [112, -40, 11], [106, 4, 9]], B)), -1, 15, -0.26);
  // Bauch
  b.wulst(glied([[...P(10, -130), 78], [...P(40, -70), 88]]), 1, 90, 0.16).wulst(glied(G([[-60, -36, 10], [40, -6, 14], [140, -40, 10]], P)), -1, 18, -0.26);
  b.haar(G([[62, -84, 7], [66, -76, 10], [62, -66, 6]], P), HAUT_D, undefined, { fein: 0.5 });
  for (const [y, x0, x1] of [[56, -150, -60], [86, -150, -64]]) b.wulst(glied(G([[x0, y, 8], [x1, y + 14, 10]], B)), -0.7, 13, -0.2);
}

const TIGER = hex('#eda338');
const TIGER_D = hex('#a4541c');
/** Schurz aus Tigerfell mit schwarzen Streifen und heller Kante, darüber ein Strohseil. */
function schurz(b: Fellblatt, g: Onigerippe): void {
  const { becken: P, h } = g, w = (-h.schw * 0.8 * Math.PI) / 180, m = P(0, 0), H = (x: number, l: number): P2 => {
    const [a, c] = P(x, -10);
    return [a + Math.sin(w) * l + x * 0.14 * (l / 200), Math.min(-14, c + Math.cos(w) * l)];
  }, farbe = (x: number, y: number): RGB => {
    const u = x - m[0], v = y - m[1], n = fbm(u / 50 + 60, v / 50 + 60, 3, 5), s = Math.sin(u * 0.062 + 2.2 * Math.sin(v * 0.022 + 1) + n * 4), d = glatt(0.5, 0.72, Math.abs(s)) * glatt(-20, 20, v + 30 * Math.sin(u * 0.05));
    return mix3(mix3(mix3(TIGER, TIGER_D, klemme(n * 1.3 - 0.35)), hex('#fbe8c0'), glatt(120, 210, v) * 0.8), hex('#1a1016'), d * 0.94);
  };
  b.form(kurve([P(-164, -44), H(-176, 70), [...H(-184, 190), 1], [...H(-136, 176), 1], [...H(-96, 232), 1], [...H(-44, 196), 1], [...H(4, 250), 1], [...H(54, 200), 1], [...H(104, 226), 1], [...H(140, 172), 1], [...H(188, 184), 1], H(186, 60), P(178, -50)] as Pt[]), { f: farbe, rund: 46, ao: 0.6, win: 1.6 });
  for (const [x, s] of [[-110, -1], [-50, 0.9], [20, -1], [110, 0.8]]) b.wulst(glied([[...H(x, 20), 12], [...H(x + 6, 190), 18]]), s, 20, s < 0 ? -0.2 : 0.1);
  const r = zufall(7);
  for (let i = 0; i < 46; i++) {
    const t = (i + r()) / 46, x = mix(-182, 186, t), l = 186 + 34 * Math.sin(t * 19) + 10 * r(), k = r();
    b.haar([[...H(x, l - 14), 9], [...H(x - 2, l + 16), 8], [...H(x - 5 + r() * 8, l + 40 + 14 * r()), 1]], k > 0.72 ? hex('#1a1016') : mix3(TIGER_D, TIGER, k), k > 0.72 ? hex('#3a2a2a') : hex('#fbe8c0'), { nk: 0.7 });
  }
  for (const d of [0, 17]) b.form(glied(G([[-168, -56 + d, 15], [0, -18 + d, 18], [184, -62 + d, 15]], P)), { f: tuch(STROH, STROH_D, 5 + d, P(0, 0)), rund: 13, ao: 0.6, aoR: 12 });
  for (let i = 0; i < 12; i++) {
    const x = -160 + i * 30, y = -56 + 38 * (1 - Math.abs(x - 8) / 176);
    b.strich(G([[x - 9, y - 12, 3.4], [x + 10, y + 30, 3.4]], P), STROH_D, { nur: true });
  }
}

/** Gebetskette aus großen dunklen Perlen, vorn ein kleiner Totenkopf. */
function kette(b: Fellblatt, g: Onigerippe): void {
  const B = g.brust, n = 13;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), [x, y] = B(mix(-118, 150, t), -130 + 128 * Math.sin(Math.PI * t) ** 0.9 + (g.h.schw * 0.5) * Math.sin(Math.PI * t));
    if (i === 7) continue;
    b.form(glied([[x - 1, y, 21], [x + 1, y, 21]]), { f: i % 3 ? hex('#4a2c5a') : GOLD, rund: 18, ao: 0.7, aoR: 12, glanz: 1.4 });
  }
  const [x, y] = B(46, 4), S = (u: number, v: number): P2 => [x + u, y + v];
  b.form(kurve(F([[-30, -24], [0, -38], [32, -22], [34, 8], [20, 20], [18, 38], [-14, 38], [-18, 20], [-32, 8]], S)), { f: mix3(ELFENBEIN, ELFENBEIN_D, 0.2), rund: 18, ao: 0.7, aoR: 12 });
  for (const u of [-9, 17]) b.form(glied(G([[u, -1, 9], [u + 2, 2, 8]], S)), { f: LACK_D, rund: 4, ao: 0, lk: 0.4, nur: true });
  for (const u of [-6, 3, 12]) b.strich(G([[u, 24, 2], [u, 37, 2]], S), LACK_D, { nur: true });
}

export function male(b: Fellblatt, g: Onigerippe): void {
  const { h } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand);
  if (!vorn) kanabo(b, waffe(h), h.kwi);
  arm(b, g.armF, 0.64, 3);
  pranke(b, g.armF.hand, wF, 0.7, zwei);
  bein(b, g.beinF, 0.6, 12);
  bein(b, g.beinN, 1, 16);
  rumpf(b, g);
  schurz(b, g);
  kette(b, g);
  kopf(b, g.kopf, h.maul, h.schw * 2 + h.weh * 2);
  if (vorn) kanabo(b, waffe(h), h.kwi);
  arm(b, g.armN, 1, 4);
  pranke(b, g.armN.hand, wN, 1, haelt);
}
