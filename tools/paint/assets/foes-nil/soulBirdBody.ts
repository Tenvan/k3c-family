// Ba-Vogel: Falkenleib mit bunten Schwingen in drei Federlagen, goldene Menschenmaske mit Perücke und Sonnenscheibe.
import { glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Fluegel, Fluggerippe } from '../foes-cave/batPose';
import { fleck, GOLD, GOLD_D, GOLD_H, gold, HOHL, KARNEOL, LAPIS, LAPIS_D, TUERKIS } from './tones';

const NACHT = hex('#141628');
const BRUST = hex('#f0d9a0');
const RUECKEN = hex('#2b7f8c');

/** Punkt auf einem Streckenzug bei Anteil t (0..1 über alle Strecken gleich verteilt nach Länge). */
function auf(p: P2[], t: number): P2 {
  const l = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), ganz = l.reduce((a, c) => a + c, 0);
  let s = klemme(t) * ganz;
  for (let i = 0; i < l.length; i++) {
    if (s <= l[i] || i === l.length - 1) return zwischen(p[i], p[i + 1], l[i] > 0 ? Math.min(1, s / l[i]) : 0);
    s -= l[i];
  }
  return p[p.length - 1];
}

interface Feder { a: P2; z: P2; w: number; f: RGB; spitze: RGB; lk: number; bieg: number }
/** Eine Feder: schmaler Kiel, breite Fahne, farbige Spitze mit goldenem Saum. */
function feder(b: Fellblatt, o: Feder): void {
  const { a, z, w, lk } = o, d = strecke(a, z) + Math.PI / 2, q = (t: number): P2 => {
    const p = zwischen(a, z, t), s = Math.sin(Math.PI * t) * o.bieg;
    return [p[0] + Math.cos(d) * s, p[1] + Math.sin(d) * s];
  }, win = strecke(a, z), L = Math.hypot(z[0] - a[0], z[1] - a[1]);
  if (L < 8) return;
  const stueck = (t0: number, t1: number, w0: number, w1: number, w2: number, f: RGB) => b.form(glied([[...q(t0), w0], [...q((t0 + t1) / 2), w1], [...q(t1), w2]]), { f, rund: w * 0.9, lk, ao: 0.45, aoR: 7, win, glanz: 0.15 });
  b.form(glied([[...q(0), w * 0.5], [...q(0.35), w * 0.9], [...q(0.75), w], [...q(0.93), w * 0.72], [...q(1), w * 0.25]]), { f: (x, y) => mix3(o.f, mix3(o.f, NACHT, 0.5), klemme(1 - Math.hypot(x - a[0], y - a[1]) / (L * 0.8))), rund: w * 0.9, lk, ao: 0.5, aoR: 8, win, glanz: 0.15 });
  stueck(0.8, 0.95, w * 0.88, w * 0.82, w * 0.5, o.spitze);
  b.strich([[...q(0.73), w * 0.24], [...q(0.79), w * 0.24]], GOLD_H, { lk, nur: true, a: 0.9 });
  b.haar([[...q(0.05), 3], [...q(0.5), 3], [...q(0.92), 1.5]], mix3(o.f, GOLD_H, 0.6), mix3(o.spitze, GOLD_H, 0.5), { lk, nk: 0.3, deck: 0.8 });
}

/** Schwinge: lange Schwungfedern in Lapis, darüber Karneol, oben türkise Schuppen; die Vorderkante ist golden gefasst. */
function schwinge(b: Fellblatt, f: Fluegel, lk0: number): void {
  const lk = lk0 * (f.oben ? 1 : 0.86), vorn: P2[] = [f.schulter, f.ellbogen, f.gelenk, zwischen(f.gelenk, f.spitzen[0], 0.55)], hinten: P2[] = [zwischen(f.schulter, f.fuss, 0.75), zwischen(f.fuss, f.spitzen[3], 0.55), f.spitzen[3], f.spitzen[2], f.spitzen[1], f.spitzen[0]];
  const lage = (n: number, teil: (t: number) => number, w: number, farbe: (i: number) => [RGB, RGB], bis = 1) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = auf(vorn, 0.04 + 0.94 * t * bis), z0 = auf(hinten, t * bis), [c, s] = farbe(i);
      feder(b, { a, z: zwischen(a, z0, teil(t)), w: w * mix(0.9, 1.06, t), f: c, spitze: s, lk, bieg: mix(10, -14, t) });
    }
  };
  lage(13, () => 1.06, 31, (i) => [i % 2 ? LAPIS : mix3(LAPIS, TUERKIS, 0.35), mix3(TUERKIS, hex('#d8fff0'), 0.25)]);
  lage(12, (t) => 0.66 - 0.06 * t, 29, (i) => [i % 2 ? KARNEOL : hex('#d8643a'), GOLD_H], 0.94);
  lage(10, (t) => 0.38 - 0.06 * t, 28, (i) => [i % 2 ? TUERKIS : hex('#4cc7b4'), LAPIS], 0.86);
  // Goldene Vorderkante
  const k: Gl[] = [[...f.schulter, 38], [...f.ellbogen, 30], [...f.gelenk, 24], [...zwischen(f.gelenk, f.spitzen[0], 0.5), 12], [...zwischen(f.gelenk, f.spitzen[0], 0.9), 4]];
  b.form(glied(k), { f: gold(4, f.gelenk), rund: 24, lk, ao: 0.6, aoR: 10, glanz: 0.5, win: strecke(f.schulter, f.gelenk) });
  for (const t of [0.15, 0.35, 0.55, 0.75]) b.form(glied([[...auf([f.schulter, f.ellbogen, f.gelenk], t), 11], [...auf([f.schulter, f.ellbogen, f.gelenk], t + 0.03), 11]]), { f: t === 0.35 || t === 0.75 ? KARNEOL : LAPIS, rund: 9, lk, ao: 0.4, aoR: 5, glanz: 0.9 });
}

/** Schwanzfächer und Fänge. */
function hinten(b: Fellblatt, g: Fluggerippe): void {
  const a = g.ort([-120, 0, 0]);
  for (const [i, z] of [-130, 130, -68, 68, 0].entries()) feder(b, { a, z: g.ort([-400 + Math.abs(z) * 0.5, -30 - z * 0.35, z]), w: 34, f: i % 2 ? LAPIS : mix3(LAPIS, TUERKIS, 0.4), spitze: i === 4 ? GOLD_H : KARNEOL, lk: 0.9, bieg: 0 });
  for (const [n, s] of [[1, -34], [0, 34]]) {
    const o = g.ort([-96, -46, s]), f = g.fuesse[n], lk = n ? 0.7 : 1, w = strecke(o, f);
    b.form(glied([[...o, 34], [...zwischen(o, f, 0.55), 24], [...zwischen(o, f, 0.7), 12]]), { f: fleck(BRUST, hex('#a87a48'), 20, 6, o), rund: 20, lk, ao: 0.5 });
    b.form(glied([[...zwischen(o, f, 0.6), 10], [...f, 11]]), { f: gold(3, f), rund: 9, lk, ao: 0.5, aoR: 6, glanz: 0.6 });
    for (const d of [-0.7, 0, 0.75, 2.6]) b.haar([[...f, 10], [f[0] + Math.cos(w + d) * 34, f[1] + Math.sin(w + d) * 34, 8], [f[0] + Math.cos(w + d + 0.5) * 56, f[1] + Math.sin(w + d + 0.5) * 56, 1]], GOLD, hex('#3a2418'), { lk, glanz: 0.6 });
  }
}

/** Falkenleib: helle, gesprenkelte Brust, türkiser Rücken. */
function rumpf(b: Fellblatt, g: Fluggerippe): void {
  const q = (x: number, y: number, r: number): Gl => [...g.ort([x, y, 0]), r], c = g.ort([0, -40, 20]), o = g.ort([0, 60, 0]), tief = Math.hypot(c[0] - o[0], c[1] - o[1]);
  b.form(glied([q(-170, 2, 30), q(-90, -2, 64), q(10, -12, 88), q(96, 4, 78), q(150, 30, 52)]), { f: (x, y) => mix3(RUECKEN, BRUST, klemme(0.35 + ((x - o[0]) * (c[0] - o[0]) + (y - o[1]) * (c[1] - o[1])) / tief ** 2)), rund: 68, ao: 0.55, win: strecke(g.ort([-100, 0, 0]), g.ort([100, 0, 0])) });
  const w = strecke(g.ort([0, 0, 0]), g.ort([-100, 0, 0]));
  for (let i = 0; i < 30; i++) {
    const x = 110 - (i % 6) * 40 - (Math.floor(i / 6) % 2) * 18, v = Math.floor(i / 6), [X, Y] = g.ort([x, -62 + v * 22, 40]);
    b.haar([[X, Y, 10], [X + Math.cos(w) * 26, Y + Math.sin(w) * 26, 2]], v > 2 ? TUERKIS : hex('#fff0c8'), v > 2 ? LAPIS : KARNEOL, { lk: 1, nk: 0.5, deck: 0.9 });
  }
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 46, v: -22, l: 15 }, { u: 82, v: -24, l: 9 }];

/** Goldene Maske mit Perücke; K = Kopfkreuz: x zur Nase, y nach unten. */
function kopf(b: Fellblatt, g: Fluggerippe): void {
  const K: Abb = (x, y) => g.kopf(x * 0.86 + 8, y * 0.86 - 4), d = g.h.maul * 9, f = fleck(hex('#2f3f86'), NACHT, 30, 31, K(0, 0)), fein = (p: Pt[], c: RGB) => b.feinform(kurve(F(p, K)), { f: c, rund: 6, ao: 0, lk: 0.35 }, 0.8);
  // Sonnenscheibe zwischen goldenen Hörnern
  for (const s of [-1, 1]) b.haar(G([[-14 + s * 22, -110, 12], [-14 + s * 62, -150, 12], [-14 + s * 54, -214, 2]], K), GOLD_D, GOLD_H, { glanz: 0.8, nk: 0.8, lk: 0.95 });
  b.form(glied(G([[-17, -158, 42], [-11, -158, 42]], K)), { f: fleck(hex('#e2553a'), hex('#9c2a22'), 40, 8, K(0, -150)), rund: 34, ao: 0.5, glanz: 0.7 });
  // Perücke
  b.form(kurve(F([[86, -74], [44, -112], [-26, -116], [-80, -84], [-104, -10], [-112, 90], [-60, 108], [-4, 96], [0, 20], [20, -40]], K)), { f, rund: 44, ao: 0.6, win: 1.6, glanz: 0.2 });
  for (let i = 0; i < 5; i++) b.wulst(glied(G([[30 - i * 16, -100 + i * 6, 3], [-22 - i * 18, -40, 5], [-10 - i * 22, 90, 4]], K)), -1, 8, -0.3);
  // Maske
  b.form(kurve(F([[2, -62], [54, -72], [92, -60], [98, -28], [96, -10], [116, 16, 1], [102, 26], [104, 40], [96, 50 + d * 0.5], [94, 72 + d], [70, 92 + d], [28, 84 + d], [-2, 48], [-10, 0]], K)), { f: gold(7, K(0, 0)), rund: 34, ao: 0.6, glanz: 0.9, win: 0.5 });
  b.wulst(glied(G([[88, -26, 8], [100, 0, 9], [108, 14, 7]], K)), 0.8, 9, 0.16);
  fein([[16, -18, 1], [42, -34], [68, -20, 1], [42, -6]], HOHL);
  fein([[74, -20, 1], [88, -32], [100, -20, 1], [88, -8]], HOHL);
  b.haar(G([[10, -36, 4], [44, -52, 8], [70, -38, 4]], K), LAPIS_D, LAPIS_D, { nk: 0.8 });
  b.haar(G([[76, -38, 4], [92, -46, 6], [102, -36, 3]], K), LAPIS_D, LAPIS_D, { nk: 0.8 });
  b.haar(G([[18, -12, 4], [-6, 0, 5], [-20, -2, 2]], K), LAPIS_D, LAPIS_D, { nk: 0.6 });
  b.haar(G([[62, 46, 2], [84, 46 + d * 0.3, 4 + d * 0.5], [100, 44, 2]], K), hex('#5c1c1a'));
  // Bart, Stirnband
  b.form(glied(G([[72, 88 + d, 12], [80, 126 + d, 13], [90, 148 + d, 8]], K)), { f: LAPIS, rund: 11, ao: 0.5, aoR: 7, glanz: 0.5 });
  for (const y of [100, 118, 136]) b.strich(G([[64 + (y - 88) * 0.25, y + d, 3.5], [90 + (y - 88) * 0.25, y - 2 + d, 3.5]], K), GOLD_H, { nur: true });
  b.form(glied(G([[-84, -62, 9], [-20, -82, 12], [50, -84, 12], [92, -68, 9]], K)), { f: gold(8, K(0, 0)), rund: 11, ao: 0.6, aoR: 8, glanz: 0.9 });
  for (const x of [-40, 6, 50]) b.form(glied(G([[x - 3, -80, 7], [x + 3, -80, 7]], K)), { f: x === 6 ? KARNEOL : TUERKIS, rund: 6, ao: 0.4, aoR: 4, glanz: 1 });
}

/** Halskragen auf der Brust. */
function kragen(b: Fellblatt, g: Fluggerippe): void {
  for (const [r, d, f] of [[1, 15, GOLD], [0.72, 13, LAPIS], [0.46, 13, KARNEOL], [0.2, 14, GOLD]] as [number, number, RGB][]) {
    const q = (x: number, y: number, z: number): P2 => g.ort([mix(150, x, r), mix(20, y, r), z * r]);
    b.form(glied([[...q(92, 60, 60), d * 0.8], [...q(84, -10, 74), d], [...q(112, -66, 34), d], [...q(140, -76, -20), d * 0.8]]), { f: f === GOLD ? gold(9, g.ort([100, 0, 0])) : f, rund: d * 0.8, ao: 0.5, aoR: 7, glanz: 0.7 });
  }
}

export function male(b: Fellblatt, g: Fluggerippe): void {
  schwinge(b, g.fern, 0.7);
  hinten(b, g);
  rumpf(b, g);
  kragen(b, g);
  schwinge(b, g.nah, 1);
  kopf(b, g);
}
