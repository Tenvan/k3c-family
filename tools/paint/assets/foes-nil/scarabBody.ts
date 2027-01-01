// Ein Skarabäus: schillernder Panzer in Blaugrün und Gold, gezackter Kopfschild mit langen Zangen, sechs dornige Beine. K = Leibkreuz des Käfers: x nach vorn, y nach unten.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, knick, neben, strecke, zwischen, type Abb } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { HUEFTE, type Kaefer, type Knaeuel } from './scarabPose';
import { GOLD, GOLD_D, GOLD_H, gold } from './tones';

const NACHT = hex('#0b1020');
/** Je Farbe: Kuppel oben, Flanke, tiefer Rand. */
const PANZER: [RGB, RGB, RGB][] = [
  [hex('#6ff0cf'), hex('#159a9c'), hex('#123f78')], [hex('#6fb4ff'), hex('#2362c4'), hex('#1b2766')], [hex('#c9f07a'), hex('#2f9f5c'), hex('#12505c')],
];

/** Schillern: Der Ton wandert von der Kuppel zum Rand und in feinen Wolken. */
function schiller(k: Kaefer): Farbe {
  const [oben, mitte, rand] = PANZER[k.farbe], [x0, y0] = k.K(0, 0), [ux, uy] = k.K(0, -1), nx = (ux - x0) / k.s, ny = (uy - y0) / k.s, d = k.lk > 0.8 ? 0 : 0.35;
  return (x, y) => {
    const h = ((x - x0) * nx + (y - y0) * ny) / k.s, n = fbm((x - x0) / 34 + 40, (y - y0) / 26 + 40, 2, 5) - 0.5, t = klemme((h + 30) / 110 + n * 0.5);
    return mix3(t > 0.5 ? mix3(mitte, oben, (t - 0.5) * 2) : mix3(rand, mitte, t * 2), NACHT, d);
  };
}

function bein(b: Fellblatt, k: Kaefer, i: number): void {
  const nah = i < 3, lk = k.lk * (nah ? 1 : 0.6), h = k.K(...HUEFTE[i]), f = k.fuesse[i], s = k.s, kopfueber = Math.cos((k.w * Math.PI) / 180) < 0, seite = (i % 3 === 2 ? -1 : 1) * (kopfueber ? -1 : 1), kn = knick(h, f, [62 * s, 74 * s], seite), ton = mix3(hex('#2b3a63'), NACHT, nah && k.lk > 0.8 ? 0.15 : 0.6);
  b.form(glied([[...h, 15 * s], [...zwischen(h, kn, 0.6), 16 * s], [...kn, 11 * s]]), { f: ton, rund: 11, lk, ao: 0.4, aoR: 8, glanz: 0.8 });
  b.form(glied([[...kn, 12 * s], [...zwischen(kn, f, 0.55), 11 * s], [...f, 5 * s]]), { f: ton, rund: 9, lk, ao: 0.4, aoR: 7, glanz: 0.8 });
  const w = strecke(kn, f);
  for (const t of [0.45, 0.7]) b.haar([[...neben(kn, f, t, -8 * seite * s), 5 * s], [neben(kn, f, t, -24 * seite * s)[0] + Math.cos(w) * 8, neben(kn, f, t, -24 * seite * s)[1] + Math.sin(w) * 8, 0.8]], GOLD, GOLD_H, { lk });
  b.form(glied([[kn[0] - 2, kn[1], 12 * s], [kn[0] + 2, kn[1], 12 * s]]), { f: GOLD, rund: 9, lk, ao: 0.4, aoR: 6, glanz: 0.9 });
}

/** Zangen: gebogen, gezackt, mit goldener Spitze; `auf` öffnet sie. */
function zangen(b: Fellblatt, K: Abb, auf: number, gross: number, lk: number): void {
  for (const s of [-1, 1]) {
    const q = auf * 30 * s, L = gross, p: Gl[] = [[132, 4 + 8 * s, 14], [164 * (1 + L * 0.1), 4 + 17 * s + q * 0.9, 13], [200 * (1 + L * 0.12), 4 + 12 * s + q * 1.25, 10], [232 * (1 + L * 0.14), 4 - 1 * s + q * 1.0, 1.5]];
    b.haar(G(p, K), mix3(GOLD_D, NACHT, 0.3), GOLD_H, { lk: lk * (s < 0 ? 0.85 : 1), nk: 0.9, glanz: 0.9, fein: 0.7 });
    b.haar(G([[182 * (1 + L * 0.1), 4 + 12 * s + q * 1.05, 7], [192 * (1 + L * 0.1), 4 - 4 * s + q * 0.9, 1]], K), GOLD, GOLD_H, { lk, glanz: 0.8 });
  }
}

function panzer(b: Fellblatt, k: Kaefer): void {
  const { K, lk } = k, f = schiller(k), auf = k.flug;
  // Bauch
  b.form(kurve(F([[-124, 8], [-90, 38], [0, 46], [90, 34], [110, 10], [40, 0], [-60, 0]], K)), { f: mix3(hex('#3a3050'), NACHT, lk > 0.8 ? 0.2 : 0.6), rund: 22, lk: lk * 0.8, ao: 0.4 });
  if (auf > 0.35) for (const [d, l] of [[0.5, 1], [0.15, 0.9]]) {
    // Hautflügel unter den Deckflügeln
    const w = -0.3 - auf * (0.35 + d), c = Math.cos(w), s = Math.sin(w), q = (x: number, y: number) => K(30 - (x * c + y * s) * l, -46 + (x * s - y * c) * l);
    b.form(kurve([q(0, -8), q(100, -34), q(310 * (0.5 + auf * 0.5), -40), q(350 * (0.5 + auf * 0.5), -6), q(290 * (0.5 + auf * 0.5), 26), q(80, 18)]), { f: hex('#ffe2a0'), rund: 12, lk: lk * 1.05, ao: 0.3, a: 0.8 });
    for (const v of [-20, 0, 14]) b.haar([[...q(10, 0), 3], [...q(320 * (0.5 + auf * 0.5), v * 1.2), 1]], GOLD_D, GOLD_D, { lk, deck: 0.7 });
  }
  const deckel = (w0: number, hell: number) => {
    const w = (w0 * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w), D: Abb = (x, y) => K(58 + (x - 58) * c - (y + 40) * s, -40 + (x - 58) * s + (y + 40) * c);
    b.form(kurve(F([[64, 6], [70, -40], [44, -78], [-10, -96], [-70, -84], [-122, -44], [-140, 6], [-104, 22], [-20, 26]], D)), { f, rund: 54, lk: lk * hell, ao: 0.7, aoR: 14, glanz: 1, win: 0.1 });
    for (const y of [0.35, 0.68]) b.wulst(glied(G([[54, mix(-76, 10, y), 3], [-30, mix(-94, 20, y), 5], [-116, mix(-52, 8, y), 3]], D)), -0.8, 7, -0.24);
    b.haar(G([[62, 8, 5], [-20, 26, 8], [-100, 20, 7], [-138, 4, 4]], D), GOLD, GOLD_H, { lk, glanz: 0.9, nk: 0.7 });
    b.haar(G([[30, -76, 3], [-16, -88, 7], [-66, -76, 4]], D), hex('#f2fff2'), hex('#d4fff0'), { lk, nk: 0.3, deck: 0.75, glanz: 1 });
  };
  if (auf > 0.08) deckel(46 * auf + 8, 0.75);
  deckel(28 * auf, 1);
}

/** Halsschild, Kopf mit Zackenkranz, Auge. */
function vorn(b: Fellblatt, k: Kaefer, gross: number): void {
  const { K, lk } = k, f = schiller(k);
  zangen(b, K, k.zange, gross, lk);
  b.form(kurve(F([[92, -38], [126, -40], [150, -22], [158, 2], [142, 22], [104, 26]], K)), { f: mix3(hex('#26406e'), NACHT, lk > 0.8 ? 0 : 0.5), rund: 20, lk, ao: 0.6, aoR: 9, glanz: 0.9 });
  for (const [x, y, u, v] of [[132, -34, 146, -58], [148, -22, 170, -38], [156, -4, 180, -12]]) b.haar(G([[x, y, 9], [u, v, 1]], K), GOLD_D, GOLD_H, { lk, glanz: 0.9 });
  b.form(kurve(F([[56, 22], [48, -30], [58, -74], [86, -76], [112, -52], [120, -12], [110, 24]] as Pt[], K)), { f, rund: 34, lk, ao: 0.7, aoR: 12, glanz: 1 });
  b.form(glied(G([[60, 18, 6], [54, -28, 8], [64, -72, 6]], K)), { f: gold(3, K(60, 0)), rund: 8, lk, ao: 0.5, aoR: 6, glanz: 0.9 });
  b.haar(G([[74, -66, 3], [94, -56, 6], [106, -32, 3]], K), hex('#f2fff2'), hex('#d4fff0'), { lk, nk: 0.3, deck: 0.7, glanz: 1 });
  b.feinform(glied(G([[130, -12, 9], [134, -12, 9]], K)), { f: NACHT, rund: 6, ao: 0.3, aoR: 4, lk: 0.5 });
}

/** Auge im Leibkreuz. */
export const AUGE: [number, number] = [132, -12];

export function male(b: Fellblatt, g: Knaeuel): void {
  for (const [n, k] of g.k.entries()) {
    for (const i of [5, 4, 3]) bein(b, k, i);
    panzer(b, k);
    vorn(b, k, n === 4 ? 1 : 0);
    for (const i of [2, 1, 0]) bein(b, k, i);
  }
}
