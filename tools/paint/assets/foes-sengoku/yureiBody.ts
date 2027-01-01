// Yurei: weißer Totenkimono, links unter rechts gekreuzt, mit langen hängenden Ärmeln; nach unten verweht er zu Nebel. Hände schlaff vor der Brust.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type P2 } from '../foes/rig';
import { stoff } from '../foes/tones';
import { streifen, winkel, type Arm, type Gerippe } from '../foes-mine/ghostPose';
import { hand } from '../foes-mine/zombieLimbs';
import { tuch } from './tones';
import { BLASS, BLASS_D, haarHinten, kopf } from './yureiHead';

const WEISS = hex('#f2f5fb');
const WEISS_D = hex('#7886b2');
const SCHATTEN = hex('#46507c');
/** Mitte des Irrlichts, das unter der fernen Hand schwebt, in deren Kreuz. */
export const FLAMME: P2 = [0, 96];

/** Bahnen des Kimonos, die nach unten verwehen. */
function schleppe(b: Fellblatt, g: Gerippe, hinten: boolean): void {
  const { o, huefte: P } = g, n = hinten ? 5 : 6, r = zufall(hinten ? 11 : 12);
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1), x = mix(-84, 78, hinten ? v : [0.02, 0.98, 0.24, 0.78, 0.42, 0.6][i]), l = (hinten ? 520 : 450) + r() * 110 - (x + 84) * 0.4, breit = hinten ? 52 : 46 + r() * 10, s = streifen({ ...o, wind: o.wind * 0.7 }, P(x, hinten ? -20 : -6), l, breit, i * 0.9 + (hinten ? 0.6 : 0)), lk = hinten ? 0.6 : 0.9 + r() * 0.1;
    b.form(glied(s), { f: tuch(hinten ? mix3(WEISS, SCHATTEN, 0.5) : WEISS, hinten ? SCHATTEN : WEISS_D, 20 + i, P(0, 0)), rund: 30, lk, ao: hinten ? 0.3 : 0.5, aoR: 16, win: 1.6 });
    b.wulst(glied(s.map(([a, c, w], j) => [a - w * 0.2, c, 4 + w * 0.18 * (1 - j / 12)] as Gl)), i % 2 ? -1 : 0.9, 14, i % 2 ? -0.26 : 0.1);
  }
}

/** Leib: schmal, Kragen überkreuz, breiter Gürtel. */
function rumpf(b: Fellblatt, g: Gerippe): void {
  const { brust: B, huefte: P } = g;
  b.form(kurve([...F([[20, -150], [74, -128], [104, -70], [90, 30], [80, 110]], B), ...F([[86, 0], [92, 60], [40, 96], [-50, 94], [-96, 56], [-86, -10]], P), ...F([[-90, 90], [-108, 0], [-108, -84], [-72, -132], [-26, -152]], B)] as Pt[]), { f: tuch(WEISS, WEISS_D, 31, B(0, 0)), rund: 66, ao: 0.5, win: 1.4 });
  for (const [x0, y0, x1, y1, s] of [[-70, -80, -44, 110, -1], [-34, -100, -12, 100, 0.8], [90, -40, 70, 110, -0.8]]) b.wulst(glied(G([[x0, y0, 9], [x1, y1, 15]], B)), s, 16, s < 0 ? -0.26 : 0.1);
  // Haut im Ausschnitt, darüber die beiden Kragenbahnen
  b.form(kurve(F([[22, -140], [66, -132], [84, -92], [64, -34, 1], [34, -80]], B)), { f: stoff(BLASS, BLASS_D, 24, 6, B(0, 0)), rund: 14, ao: 0.5 });
  b.form(glied(G([[72, -128, 14], [84, -70, 15], [52, 30, 15], [20, 96, 12]], B)), { f: tuch(WEISS, WEISS_D, 32, B(0, 0)), rund: 12, ao: 0.6, aoR: 9 });
  b.form(glied(G([[2, -144, 15], [34, -70, 17], [66, 14, 16], [84, 90, 12]], B)), { f: tuch(WEISS, WEISS_D, 33, B(0, 0)), rund: 13, ao: 0.7, aoR: 11 });
  // Gürtel
  b.form(kurve([...F([[-96, 86], [0, 108], [90, 84]], B), ...F([[92, 4], [4, 26], [-98, 6]], P)] as Pt[]), { f: tuch(hex('#aab6d8'), SCHATTEN, 34, B(0, 0)), rund: 20, ao: 0.7, aoR: 12 });
  b.strich(G([[-92, -14, 4], [0, 4, 5], [90, -16, 4]], P), WEISS, { ao: 0.4, aoR: 5 });
}

/** Arm im weiten Ärmel: Der Stoff hängt als lange Tasche vom Unterarm, die Hand knickt schlaff ab. */
function arm(b: Fellblatt, g: Gerippe, a: Arm, lk: number, dreh: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, w = winkel(a), q = (t: number, v: number) => neben(e, h, t, v), f = tuch(mix3(WEISS, SCHATTEN, lk > 0.9 ? 0 : 0.3), lk > 0.9 ? WEISS_D : SCHATTEN, seed, e), o = { ...g.o, zug: g.o.zug * 0.8, wind: g.o.wind * 0.6, lang: 1 };
  b.feinform(glied([[...q(0.4, 0), 19], [...q(0.8, 0), 14], [...h, 15]]), { f: stoff(BLASS, BLASS_D, 22, seed, e), rund: 13, lk, ao: 0.4, win: w }, 0.6);
  hand(b, h, w + (dreh * Math.PI) / 180, lk > 0.9 ? 1 : 0.9, 0, stoff(BLASS, BLASS_D, 20, seed, h));
  // Tasche: zwischen Ellbogen und Ärmelsaum, zwei Strömungslinien begrenzen sie
  const l = 250 + 30 * Math.sin(seed), saum = q(0.74, 0), innen = streifen(o, e, l * 0.92, 1, seed * 0.3), aussen = streifen(o, saum, l, 1, seed * 0.3 + 0.5), m = (i: number, t: number): P2 => zwischen([innen[i][0], innen[i][1]], [aussen[i][0], aussen[i][1]], t);
  b.form(kurve([zwischen(s, e, 0.6), ...[2, 4, 6, 8].map((i) => m(i, 0)), [...m(10, 0), 1], m(10, 0.5), [...m(10, 1), 1], ...[8, 6, 4, 2].map((i) => m(i, 1)), [...saum, 1]] as Pt[]), { f, rund: 30, lk: lk * 0.94, ao: 0.5, win: 1.6 });
  for (const [t, v] of [[0.3, -1], [0.62, 0.9], [0.84, -0.8]]) b.wulst(glied([1, 4, 7, 9].map((i) => [...m(i, t), 7 + i * 0.8] as Gl)), v, 14, v < 0 ? -0.26 : 0.1);
  b.strich([[...m(10, 0.02), 4], [...m(10, 0.5), 5], [...m(10, 0.98), 4]], hex('#aab6d8'), { lk, nur: true });
  b.form(glied([[...s, 56], [...zwischen(s, e, 0.5), 54], [...e, 50], [...q(0.4, 4), 48], [...q(0.74, 6), 46]]), { f, rund: 32, lk, ao: 0.6, win: (x, y) => (Math.hypot(x - h[0], y - h[1]) < Math.hypot(x - s[0], y - s[1]) ? w : strecke(s, e)) });
  b.wulst(glied([[...neben(s, e, 0.2, 22), 8], [...neben(s, e, 0.9, 14), 12]]), -0.9, 13, -0.24).wulst(glied([[...q(0.1, -20), 8], [...q(0.66, -22), 9]]), 0.8, 11, 0.1);
  b.form(glied([[...q(0.74, 36), 9], [...q(0.77, 6), 12], [...q(0.74, -30), 9]]), { f: mix3(SCHATTEN, hex('#171a30'), 0.4), rund: 7, lk: lk * 0.6, ao: 0.3, aoR: 5 });
}

export function male(b: Fellblatt, g: Gerippe): void {
  haarHinten(b, g);
  schleppe(b, g, true);
  arm(b, g, g.armF, 0.78, klemme(g.o.pendel * 0.5, -30, 60), 41);
  rumpf(b, g);
  schleppe(b, g, false);
  kopf(b, g);
  arm(b, g, g.armN, 1, 30 + g.o.nd, 47);
}
