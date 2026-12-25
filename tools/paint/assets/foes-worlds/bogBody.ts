// Leib des Moorgeists: Rippen aus Wurzeln unter nassem Moos, unten Schleppen aus Tang und Wasser, dürre Hände; die ferne hält ein Irrlicht im Wurzelkorb.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { stoff, type Farbe } from '../foes/tones';
import { mitteArm, streifen, winkel, type Arm, type Gerippe } from '../foes-mine/ghostPose';
import { hand } from '../foes-mine/zombieLimbs';
import { HAUT, HAUT_D, kopf, LEER, MOOS, MOOS_D, MOOS_H, moos, WURZEL, WURZEL_D } from './bogHead';

const TANG = hex('#5a8a52');
const TANG_D = hex('#173a33');
const TANG_H = hex('#c4e68a');
const WASSER = hex('#7fc4b4');
/** Mitte des Irrlichts im Wurzelkorb, in dessen Kreuz. */
export const FLAMME: P2 = [0, 84];

const haut = ([ox, oy]: P2): Farbe => (x, y) => mix3(HAUT, HAUT_D, klemme(fbm((x - ox) / 20 + 9, (y - oy) / 26 + 9, 2, 5) * 2 - 0.5));
const holz = (x: number, y: number): RGB => mix3(WURZEL, WURZEL_D, klemme(fbm(x / 14 + 20, y / 34 + 20, 3, 15) * 1.8 - 0.5));

/** Schleppe aus Tangblättern mit heller Mittelrippe, dazwischen dünne Wurzelfäden. */
function schleppe(b: Fellblatt, g: Gerippe, hinten: boolean): void {
  const { o, huefte: P } = g, n = hinten ? 5 : 6, r = zufall(hinten ? 11 : 12);
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1), x = mix(-92, 82, hinten ? v : [0.06, 0.94, 0.3, 0.74, 0.46, 0.6][i]), l = (hinten ? 510 : 420) + r() * 130 - (x + 84) * 0.45, breit = hinten ? 40 : 28 + r() * 16, s = streifen(o, P(x, hinten ? -10 : 0), l, breit, i * 1.7 + (hinten ? 0.6 : 0)), lk = hinten ? 0.58 : 0.86 + r() * 0.14, kalt = r();
    // Gewellter Blattrand
    const blatt = s.map(([a, c, w], j) => [a, c, w * (1 + 0.2 * Math.sin(j * 2.1 + i))] as Gl);
    b.form(glied(blatt), { f: stoff(mix3(mix3(TANG, WASSER, kalt * 0.45), TANG_D, hinten ? 0.55 : 0.1), TANG_D, 40, 20 + i, P(0, 0)), rund: 22, lk, ao: hinten ? 0.2 : 0.55, aoR: 14, win: (_x, y) => (y > -300 ? 2 : 1.6) });
    b.haar(s.map(([a, c, w], j) => [a + w * 0.1, c, (j < 1 ? 1 : 5) * (1 - j / 11)] as Gl), TANG_H, mix3(TANG_H, WASSER, 0.6), { deck: hinten ? 0.3 : 0.75, nk: 0.5, lk });
    for (let j = 0; j < 3; j++) {
      const [a, c] = s[7 + j], [d, e] = s[Math.min(10, 8 + j)], w = Math.atan2(e - c, d - a) + (j - 1) * 0.5;
      b.haar([[a, c, 7], [a + Math.cos(w) * 30, c + Math.sin(w) * 30, 5], [a + Math.cos(w + 0.3) * 66, Math.min(-6, c + Math.sin(w + 0.3) * 66), 0.6]], mix3(TANG, TANG_D, 0.4), WASSER, { lk, nk: 0.6, deck: 0.9 });
    }
  }
  if (!hinten) faeden(b, g, r);
}
/** Dünne Wurzelfäden vor den Blättern. */
function faeden(b: Fellblatt, { o, huefte: P }: Gerippe, r: () => number): void {
  for (let i = 0; i < 6; i++) {
    const s = streifen(o, P(mix(-80, 84, r()), 10), 260 + r() * 200, 6, i * 0.9 + 3);
    b.haar(s.map(([a, c, w]) => [a, c, Math.max(0.8, w * 0.7)] as Gl), WURZEL, hex('#a88a5c'), { lk: 0.95 });
  }
}

/** Rumpf: dunkle Höhlung, darüber gebogene Wurzelrippen und Moospolster auf Schultern und Bauch. */
function rumpf(b: Fellblatt, g: Gerippe): void {
  const { brust: B, huefte: P } = g, r = zufall(35);
  b.form(kurve([...F([[20, -150], [78, -128], [108, -70], [90, 30], [70, 110]], B), ...F([[84, 0], [88, 60], [30, 92], [-50, 88], [-96, 52], [-84, -10]], P), ...F([[-96, 90], [-118, 0], [-116, -80], [-76, -130], [-26, -152]], B)] as Pt[]), { f: stoff(hex('#2c4a38'), LEER, 50, 31, B(0, 0)), rund: 70, ao: 0.5, win: 1.5 });
  for (let i = 0; i < 5; i++) {
    const y = -84 + i * 40, s = 1 - i * 0.05;
    b.form(glied(G([[-100 * s, y - 14, 9], [-40, y + 16, 12], [36, y + 22, 12], [92 * s, y - 6, 7], [102 * s, y - 24, 3]], B)), { f: holz, rund: 11, ao: 0.6, aoR: 10, win: 0.2 });
    b.haar(G([[-80 * s, y - 12, 2], [-20, y + 13, 4], [70, y + 6, 2]], B), hex('#b79c70'), hex('#c8b080'), { nk: 0.4, deck: 0.65 });
  }
  b.form(glied(G([[34, -130, 13], [46, -40, 13], [28, 60, 12], [36, 170, 10]], B)), { f: holz, rund: 12, ao: 0.6, aoR: 10, win: 1.5 });
  moos(b, r, (u, v) => B(mix(-118, 60, u), mix(-156, -70, v) + 90 * (u - 0.35) ** 2), 80, 20);
  // Moosbart am Bauch, darunter der Ansatz der Schleppen
  moos(b, r, (u, v) => P(mix(-100, 92, u), mix(-46, 24, v)), 90, 22, 0.95);
}

/** Behang aus Moos, der von Schulter und Ellbogen tropft. */
function behang(b: Fellblatt, g: Gerippe, p: P2, l: number, n: number, seed: number, lk: number): void {
  const o = { ...g.o, zug: g.o.zug * 0.7 }, r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const q: P2 = [p[0] + (r() - 0.5) * 44, p[1] + r() * 14], s = streifen(o, q, l * (0.6 + r() * 0.6), 9, i + seed), k = r();
    b.haar(s.map(([a, c, w]) => [a, c, Math.max(0.8, w)] as Gl), mix3(MOOS_D, MOOS, 0.3 + 0.6 * k), mix3(MOOS, MOOS_H, k), { lk, nk: 0.85 });
  }
}

/** Arm: Wurzelholz um einen blassen Unterarm, Moos auf dem Oberarm. */
function arm(b: Fellblatt, g: Gerippe, a: Arm, lk: number, greift: number, dreh: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, w = winkel(a), r = zufall(seed), q = (t: number, v: number) => neben(e, h, t, v);
  b.feinform(glied([[...e, 26], [...mitteArm(a, 0.45), 21], [...mitteArm(a, 0.84), 14], [...mitteArm(a, 0.99), 16]]), { f: haut(e), rund: 15, lk, ao: 0.4, aoR: 8, win: w }, 0.6);
  hand(b, h, w + (dreh * Math.PI) / 180, lk > 0.9 ? 1 : 0.91, greift, haut(h));
  // Zwei Ranken winden sich um den Unterarm
  for (const u of [0, 1]) b.haar([0, 1, 2, 3, 4].map((i) => [...q(0.05 + i * 0.2, (i + u) % 2 ? 19 - i * 2 : 2 * i - 19), 6 - i * 0.6] as Gl), WURZEL_D, WURZEL, { lk, nk: 0.8 });
  behang(b, g, e, 130, 7, seed + 2, lk * 0.9);
  b.form(glied([[...s, 48], [...zwischen(s, e, 0.45), 36], [...e, 30], [...q(0.16, 0), 24]]), { f: holz, rund: 26, lk, ao: 0.55, aoR: 13, win: strecke(s, e) });
  for (const v of [-20, 4, 22]) b.haar([[...neben(s, e, 0.1, v * 1.2), 4], [...neben(s, e, 0.6, v * 0.8 + 4), 5], [...neben(s, e, 1.02, v * 0.6), 2]], hex('#8f6d48'), hex('#b2946a'), { deck: 0.65, nk: 0.5, lk });
  moos(b, r, (u, v) => neben(s, e, mix(-0.24, 0.55, v), mix(-50, 50, u) * (1 - v * 0.3)), 60, 20, lk);
}

/** Wurzelkorb um das Irrlicht. L hängt an der Hand, y nach unten; verlischt das Licht, bleibt ein dunkler Knoten. */
function korb(b: Fellblatt, L: Abb, licht: number, vorn: boolean): void {
  if (!vorn) {
    b.feinform(kurve(F([[-34, 84], [0, 44], [34, 84], [0, 126]], L)), { f: mix3(hex('#16302a'), hex('#8fe8b4'), klemme(licht * 1.2) ** 1.4), rund: 26, ao: 0, lk: 0.9 }, 0.8);
    for (const s of [-1, 1]) b.haar(G([[0, 6, 5], [22 * s, 40, 6], [26 * s, 92, 5], [0, 138, 3]], L), WURZEL_D, WURZEL_D, { lk: 0.7 });
    return;
  }
  b.strich(G([[0, -14, 6], [4, 10, 7]], L), WURZEL);
  for (const [x, d] of [[-52, 8], [50, 8], [-12, 6]]) b.haar(G([[2, 0, d], [x * 0.8, 34, d], [x, 84, d * 0.9], [x * 0.55, 128, d * 0.8], [x * 0.1, 152, 2]], L), WURZEL, hex('#8f6d48'), { lk: 1 });
  for (const [x, l] of [[-6, 210], [8, 188]]) b.haar(G([[x * 0.3, 140, 4], [x, 170, 3], [x * 2, l, 0.8]], L), WURZEL, WURZEL, {});
}

export function male(b: Fellblatt, g: Gerippe): void {
  schleppe(b, g, true);
  korb(b, g.laterne, g.o.licht, false);
  arm(b, g, g.armF, 0.78, 1, 0, 41);
  korb(b, g.laterne, g.o.licht, true);
  rumpf(b, g);
  schleppe(b, g, false);
  kopf(b, g.kopf, g.o);
  arm(b, g, g.armN, 1, 0, g.o.nd, 47);
}
