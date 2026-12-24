// Leib des Grubengeists: zerschlissenes Arbeitshemd mit Hosenträgern, unten in lange Schleppen aufgelöst; dürre Hände, in der fernen die Grubenlaterne.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { stoff, type Farbe } from '../foes/tones';
import { BLASS, BLASS_D, kopf, LEER } from './ghostHead';
import { mitteArm, streifen, winkel, type Arm, type Gerippe } from './ghostPose';
import { hand } from './zombieLimbs';

const TUCH = hex('#9cc0be');
const TUCH_D = hex('#2f5560');
const TUCH_H = hex('#e2f6ec');
const EISEN = hex('#8b8f98');
const EISEN_D = hex('#23222e');
/** Mitte des Lichts in der Laterne, in ihrem Kreuz. */
export const FLAMME: P2 = [0, 84];

const haut = ([ox, oy]: P2): Farbe => (x, y) => mix3(BLASS, BLASS_D, klemme(fbm((x - ox) / 20 + 9, (y - oy) / 26 + 9, 2, 5) * 2 - 0.5));

/** Schleppe: breite Streifen in zwei Lagen, die hintere dunkel. */
function schleppe(b: Fellblatt, g: Gerippe, hinten: boolean): void {
  const { o, huefte: P } = g, n = hinten ? 4 : 5, r = zufall(hinten ? 11 : 12);
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1), x = mix(-84, 78, hinten ? v : [0.1, 0.92, 0.32, 0.72, 0.52][i]), l = (hinten ? 500 : 430) + r() * 120 - (x + 84) * 0.45, breit = hinten ? 48 : 40 + r() * 14, s = streifen(o, P(x, hinten ? -10 : 6), l, breit, i * 1.7 + (hinten ? 0.6 : 0)), lk = hinten ? 0.6 : 0.86 + r() * 0.14;
    b.form(glied(s), { f: stoff(mix3(TUCH, TUCH_D, hinten ? 0.6 : 0.12 + 0.3 * r()), TUCH_D, 44, 20 + i, P(0, 0)), rund: 30, lk, ao: hinten ? 0.2 : 0.55, aoR: 14, win: (_x, y) => (y > -300 ? 2 : 1.6) });
    // Falte und heller Saum laufen den Streifen entlang, an der Spitze reißt er in Fäden
    b.haar(s.map(([a, c, w], j) => [a + w * 0.45, c - w * 0.12, (j < 1 ? 1 : 5) * (1 - j / 11)] as Gl), TUCH_H, TUCH_H, { deck: hinten ? 0.35 : 0.7, nk: 0.5, lk });
    for (let j = 0; j < 3; j++) {
      const [a, c] = s[7 + j], [d, e] = s[Math.min(10, 8 + j)], w = Math.atan2(e - c, d - a) + (j - 1) * 0.45;
      b.haar([[a, c, 8], [a + Math.cos(w) * 34, c + Math.sin(w) * 34, 5], [a + Math.cos(w + 0.3) * 72, Math.min(-6, c + Math.sin(w + 0.3) * 72), 0.6]], mix3(TUCH, TUCH_D, 0.4), TUCH_H, { lk, nk: 0.6, deck: 0.9 });
    }
  }
}

/** Hemd vom Kragen zum Gürtel, mit tiefen Längsfalten und dunklen Hosenträgern. */
function hemd(b: Fellblatt, g: Gerippe): void {
  const { brust: B, huefte: P } = g, W = (p: Gl[]) => glied(G(p, B));
  b.form(kurve([...F([[20, -150], [78, -128], [110, -70], [96, 30], [84, 110]], B), ...F([[88, 0], [92, 60], [30, 92], [-50, 88], [-98, 52], [-90, -10]], P), ...F([[-104, 90], [-124, 0], [-116, -80], [-76, -130], [-26, -152]], B)] as Pt[]), { f: stoff(TUCH, TUCH_D, 60, 31, B(0, 0)), rund: 74, ao: 0.5, win: 1.5 });
  for (const [p, k] of [[[[-30, -110, 7], [-58, 20, 14], [-60, 190, 12]], -1], [[[4, -100, 8], [-14, 40, 15], [-8, 200, 12]], 0.9], [[[44, -90, 6], [34, 60, 13], [40, 200, 11]], -1], [[[78, -60, 6], [72, 60, 11], [74, 180, 9]], 0.8]] as [Gl[], number][]) b.wulst(W(p), k, 14, k < 0 ? -0.34 : 0.2);
  for (const p of [[[56, -122, 12], [70, -20, 13], [62, 160, 12]], [[-40, -138, 12], [-34, 0, 14], [-46, 164, 12]]] as Gl[][]) {
    b.feinform(glied(G(p, B)), { f: mix3(TUCH_D, LEER, 0.45), rund: 8, ao: 0.4, aoR: 8, win: 1.5 }, 0.5);
    b.strich(G(p.map(([x, y]) => [x + 8, y, 3]), B), BLASS_D, { a: 0.6 });
  }
  // Riss über dem Herzen: darin ist nichts
  b.feinform(kurve(F([[2, -52, 1], [26, -40], [44, -56, 1], [38, -8], [50, 26, 1], [22, 12], [4, 34, 1], [8, -8]], B)), { f: LEER, rund: 10, ao: 0, lk: 0.35, nur: true }, 0.7);
  const r = zufall(35);
  for (let i = 0; i < 8; i++) b.haar(G([[6 + (i % 2) * 34, -48 + i * 10, 5], [18 + r() * 12, -40 + i * 11, 0.8]], B), TUCH_H, TUCH, { nk: 0.6 });
  b.form(kurve(F([[-80, -126], [-24, -160], [40, -156], [92, -120, 1], [80, -88, 1], [36, -112], [-20, -116], [-60, -98, 1]], B)), { f: stoff(mix3(TUCH, TUCH_H, 0.25), TUCH_D, 30, 33, B(0, 0)), rund: 15, ao: 0.6, aoR: 12, win: 0.3 });
}

/** Der Gurt hält Hemd und Schleppe zusammen. */
function gurt(b: Fellblatt, P: Abb): void {
  b.form(glied(G([[-98, -2, 16], [-6, 20, 20], [94, -4, 16]], P)), { f: mix3(TUCH_D, LEER, 0.3), rund: 12, ao: 0.6, aoR: 10, win: 0.1 });
  b.strich(G([[-92, -12, 2], [-6, 7, 4], [88, -14, 2]], P), BLASS_D, { a: 0.7 });
  b.feinform(kurve(F([[26, -8], [64, -14], [68, 24], [32, 32]], P)), { f: EISEN, rund: 9, glanz: 0.9, ao: 0.5, aoR: 6 });
}

/** Ärmel, am Ellbogen geknickt und am Saum zerrissen, daraus ein dürrer Unterarm mit freiem Handgelenk. */
function arm(b: Fellblatt, g: Gerippe, a: Arm, lk: number, greift: number, dreh: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, w = winkel(a), r = zufall(seed), f = stoff(mix3(TUCH, TUCH_D, lk > 0.9 ? 0 : 0.3), TUCH_D, 40, seed, e), q = (t: number, v: number) => neben(e, h, t, v);
  b.feinform(glied([[...e, 28], [...mitteArm(a, 0.45), 22], [...mitteArm(a, 0.84), 13.5], [...mitteArm(a, 0.99), 16]]), { f: haut(e), rund: 15, lk, ao: 0.4, aoR: 8, win: w }, 0.6);
  // Elle und Speiche unter der Haut, Knöchel am Gelenk
  b.wulst(glied([[...q(0.4, 3), 4], [...q(0.8, 1), 3]]), -0.9, 5, -0.3).wulst(glied([[...q(0.86, -7), 5], [...q(0.92, -7), 4]]), 0.9, 5, 0.2);
  hand(b, h, w + (dreh * Math.PI) / 180, lk > 0.9 ? 1 : 0.91, greift, haut(h));
  // Fetzen hängen nur vom Ellbogen, der Unterarm bleibt frei
  for (let i = 0; i < 4; i++) {
    const p = neben(e, h, -0.02 + i * 0.1, 22 - i * 2), l = 104 + r() * 56 - i * 16, o = { ...g.o, zug: g.o.zug * 0.8 };
    b.form(glied(streifen(o, p, l, 17, i + seed)), { f, rund: 12, lk: lk * 0.8, ao: 0.35, aoR: 8, win: 1.6 });
  }
  const saum: Pt[] = [];
  for (let i = 0; i < 5; i++) {
    const v = mix(32, -32, (i + 0.5) / 5);
    saum.push([...q(0.44 + r() * 0.16, v + 3), 1], [...q(0.33 + r() * 0.04, v - 6), 1]);
  }
  b.feinform(kurve([[...q(0.12, 35), 1], ...saum, [...q(0.12, -35), 1]]), { f, rund: 10, lk: lk * 0.95, ao: 0.8, aoR: 9, win: w }, 0.6);
  b.form(glied([[...s, 54], [...zwischen(s, e, 0.45), 41], [...e, 35], [...q(0.12, 0), 38], [...q(0.34, 0), 33]]), { f, rund: 28, lk, ao: 0.55, aoR: 13, win: strecke(s, e) });
  b.wulst(glied([[...neben(s, e, 0.1, -16), 11], [...neben(s, e, 0.75, -10), 8]]), 0.7, 11, 0.16).wulst(glied([[...neben(s, e, 0.2, 20), 7], [...neben(s, e, 0.8, 14), 5]]), -0.9, 8, -0.3);
  // Stauchfalten fächern aus der Ellenbeuge
  for (const [t, u] of [[0.78, 0.9], [1, 0.97], [1.18, 1.04]]) b.wulst(glied([[...neben(s, e, t, 36), 3], [...neben(s, e, mix(t, u, 0.6), 4), 6], [...neben(s, e, u, -32), 3]]), -1.1, 6, -0.34);
  b.haar([[...neben(s, e, 0.05, -42), 3], [...neben(s, e, 0.6, -34), 5], [...neben(s, e, 0.98, -30), 2]], TUCH_H, TUCH_H, { deck: 0.65, nk: 0.5, lk });
}

/** Grubenlaterne: Bügel, Blechdach, vier Stäbe, Boden. L hängt an der Hand, y nach unten; ohne Licht wird das Glas stumpf und dunkel. */
function laterne(b: Fellblatt, L: Abb, licht: number): void {
  const f: Farbe = (x, y) => mix3(EISEN, EISEN_D, klemme(fbm(x / 22, y / 22, 2, 12) * 2 - 0.4)), glas: RGB = mix3(hex('#3b3344'), hex('#e8a6dc'), klemme(licht * 1.25) ** 1.4), fein = (p: Pt[], farbe: Farbe | RGB, rund: number, lk = 1) => b.feinform(kurve(F(p, L)), { f: farbe, rund, lk, ao: 0.35, aoR: 7, glanz: 0.9 }, 0.85);
  b.strich(G([[-30, 34, 5], [-26, 2, 5], [0, -14, 5.5], [26, 2, 5], [30, 34, 5]], L), EISEN);
  b.feinform(kurve(F([[-34, 46], [34, 46], [38, 122], [-38, 122]], L)), { f: glas, rund: 20, ao: 0, lk: 0.9 }, 0.8);
  fein([[-50, 48, 1], [-26, 26], [-12, 14, 1], [12, 14, 1], [26, 26], [50, 48, 1]], f, 13);
  fein([[-46, 118, 1], [46, 118, 1], [50, 140, 1], [-50, 140, 1]], f, 9);
  for (const x of [-37, -13, 13, 37]) b.strich(G([[x * 0.94, 46, 4], [x, 122, 4]], L), mix3(EISEN, EISEN_D, 0.5), { glanz: 0.7 });
  b.strich(G([[-46, 45, 2], [0, 40, 3.5], [46, 45, 2]], L), hex('#e6e2f0'), { a: 0.8 });
}

export function male(b: Fellblatt, g: Gerippe): void {
  schleppe(b, g, true);
  laterne(b, g.laterne, g.o.licht);
  arm(b, g, g.armF, 0.8, 1, 0, 41);
  hemd(b, g);
  schleppe(b, g, false);
  gurt(b, g.huefte);
  kopf(b, g.kopf, g.o);
  arm(b, g, g.armN, 1, 0, g.o.nd, 47);
}
