// Doppeltruhe: breite Königstruhe mit zwei großen Schlössern, blau und rot emailliert. Jeder Monarch öffnet eines; ein offenes Schloss glüht und trägt den Schlüssel.
import { Blatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { band, EICHE } from './chest';
import { EISEN, EISEN_D, fertig, GOLD, GOLD_D, GOLD_H, kippe, lage, oval, still, stueck, type Farbe, type P2 } from './common';
import { Glut, GLUT_GOLD, GLUT_WEISS } from './glow';

/** Halbe Breite, Höhe des Kastens, Tiefe nach rechts hinten, Lage der Schlösser. */
const B = 45, K = 30, T: P2 = [7, -5], SCHLOSS: P2[] = [[-22, -20], [22, -20]], EMAIL: RGB[] = [hex('#2c5fc4'), hex('#b32a35')];
const SEITE: Farbe = (x, y) => mix3(EICHE(x * 2.4, y), hex('#2d1c13'), 0.42), BESCHLAG: Farbe = (x, y) => mix3(GOLD_D, GOLD, klemme(0.5 + Math.sin(x * 0.5 + y * 0.3) * 0.5));

function messing(b: Blatt, p: Gl[]): void {
  b.form(glied(p), { f: BESCHLAG, rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.9 });
}

/** Kasten mit Brettern, Eisenbändern außen und dem breiten Messingband, das die beiden Hälften trennt. */
function kasten(b: Blatt): void {
  b.form([[B - 1, 1], [B + T[0], T[1] + 1], [B + T[0], T[1] - K], [B - 1, -K]], { f: SEITE, rund: 2, ao: 0.4 });
  kippe(b, 0.75, 0);
  b.form(kurve([[-B, 0.8, 1], [B, 0.8, 1], [B + 0.6, -K, 1], [-B - 0.6, -K, 1]]), { f: EICHE, rund: 2.6, ao: 0.4, aoR: 3, win: 0 });
  for (const y of [-10, -20]) b.wulst(glied([[-B, y, 0.7], [0, y + 0.4, 0.8], [B, y - 0.2, 0.7]]), -1.4, 0.8, -0.85);
  for (const x of [-B + 1.6, B - 1.6]) band(b, [[x, 1, 2.2], [x, -K, 2.2]], [[x, -5], [x, -15], [x, -25]]);
  band(b, [[B + T[0] - 1.2, T[1] + 1, 1.2], [B + T[0] - 1.2, T[1] - K, 1.2]], []);
  band(b, [[-B - 1, -1.4, 1.7], [B + 1, -1.4, 1.7]], [[-30, -1.4], [-12, -1.4], [12, -1.4], [30, -1.4]]);
  messing(b, [[0, 1, 3.6], [0, -K, 3.6]]);
  for (const y of [-5, -14, -23]) b.strich([[0, y, 1.2], [0.1, y, 1.2]], GOLD_H, { glanz: 1, ao: 0.4, aoR: 1 });
}

/** Rundes Schloss: Messingrand mit Nieten, Emailfeld in der Farbe des Monarchen, Schlüsselloch. */
function schloss(b: Blatt, nr: 0 | 1, auf: boolean): void {
  const [x, y] = SCHLOSS[nr], f = EMAIL[nr], loch = auf ? hex('#fff0c0') : hex('#140d0a');
  b.form(kurve([[x - 4.4, y - 8, 1], [x + 4.4, y - 8, 1], [x + 3.6, y - 14], [x - 3.6, y - 14]]), { f: BESCHLAG, rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.9 });
  b.form(oval(x, y, 10.4, 10.4), { f: (u, v) => mix3(GOLD, u + v < x + y ? GOLD_H : GOLD_D, 0.55), rund: 2.4, ao: 0.8, aoR: 3, glanz: 1 });
  b.form(oval(x, y, 7.4, 7.4), { f: (u, v) => mix3(f, [f[0] * 0.4, f[1] * 0.4, f[2] * 0.5], klemme((u - x + v - y) / 14 + 0.35)), rund: 1.6, flach: -0.6, ao: 0.3, aoR: 1, glanz: 0.9 });
  for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2 + 0.39; b.strich([[x + Math.cos(w) * 8.9, y + Math.sin(w) * 8.9, 0.7], [x + Math.cos(w) * 8.9 + 0.1, y + Math.sin(w) * 8.9, 0.7]], GOLD_D, { ao: 0.3, aoR: 0.5 }); }
  b.strich([[x, y - 1.6, 2.2], [x + 0.1, y - 1.6, 2.2]], loch, { lk: auf ? 1 : 0.2 }).strich([[x, y - 0.6, 1], [x, y + 4.4, 1.6]], loch, { lk: auf ? 1 : 0.2 });
  if (auf) schluessel(b, x, y);
}

/** Goldener Schlüssel, steckt schräg im Schloss. */
function schluessel(b: Blatt, x: number, y: number): void {
  const l = lage(x + 0.6, y - 0.6, 0.7);
  b.form(glied(l.gl([[0, 0, 1.3], [0, 11, 1.3]])), { f: GOLD_H, rund: 1, ao: 0.7, aoR: 1.6, glanz: 1 });
  for (const [u, v] of [[-2.8, 13.4], [2.8, 13.4], [0, 16.4]]) b.form(oval(...l.p(u, v), 2.8, 2.8, 0, 18), { f: GOLD, rund: 1.2, ao: 0.6, aoR: 1.2, glanz: 1 });
}

/** Geschlossener, gewölbter Deckel. */
function deckel(b: Blatt): void {
  const y = -K, r = 20;
  b.form(kurve([[B, y, 1], [B + T[0], y + T[1], 1], [B + T[0] - 0.4, y + T[1] - r * 0.6], [B + T[0] - 6, y + T[1] - r + 2], [B - 6, y - r, 1], [B - 0.6, y - r * 0.6]]), { f: SEITE, rund: 2.4, ao: 0.4 });
  kippe(b, 0.7, -0.15);
  b.form(kurve([[-B - 0.6, y, 1], [-B - 0.2, y - r * 0.6], [-B + 5.4, y - r], [-B + 13, y - r + T[1], 1], [B + T[0] - 7, y - r + T[1] + 1, 1], [B - 5, y - r], [B, y - r * 0.6], [B + 0.6, y, 1]]), { f: EICHE, rund: 10, ao: 0.6, aoR: 3, win: 0 });
  for (const h of [0.32, 0.64]) b.wulst(glied([[-B, y - r * h, 0.6], [0, y - r * h - 0.4, 0.7], [B, y - r * h, 0.6]]), -1.3, 0.8, -0.8);
  for (const [x, u] of [[-B + 1.8, 3], [-22, 3], [22, 2], [B - 1.8, -3.4]]) band(b, [[x, y, 2.2], [x + u * 0.16, y - r * 0.6, 2.2], [x + u, y - r - 0.4, 2], [x + u + 4, y - r + T[1] + 1, 1.6]], [[x, y - 5], [x + u * 0.2, y - 13]]);
  messing(b, [[0, y, 3.6], [0.6, y - r * 0.6, 3.6], [3.4, y - r - 0.8, 3.2], [7.4, y - r + T[1] + 0.6, 2.6]]);
  b.form(glied([[-B - 1, y - 0.4, 2], [0, y + 0.2, 2], [B + 1, y - 0.4, 2]]), { f: (x, v) => mix3(EISEN, EISEN_D, klemme((v - y) / 3 + Math.sin(x) * 0.2)), rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.6, win: 0 });
  const l = lage(1.4, y - r * 0.55, 0, 1.15);
  b.form(kurve(l.pt([[-6.4, 4.2, 1], [-7.4, -4, 1], [-3, -0.2, 1], [0, -6.4, 1], [3, -0.2, 1], [7.4, -4, 1], [6.4, 4.2, 1]]), true, 3), { f: (x, v) => mix3(GOLD_H, GOLD, klemme((x + v - y + 14) / 12)), rund: 2, ao: 0.8, aoR: 2, glanz: 1 });
}

/** Offenes Schloss: Licht aus dem Loch, Ring und Stern. */
function schlossglut(g: Glut, nr: 0 | 1, k = 1): void {
  const [x, y] = SCHLOSS[nr];
  g.schein(x, y, 22, GLUT_GOLD, 0.42 * k, 1.6).schein(x, y - 0.6, 4.6, GLUT_WEISS, 1.1 * k, 1).stern(x, y - 1.6, 9, 0.55 * k);
}

/** Geschlossene Truhe; `auf` = Schloss, das ein Monarch schon geöffnet hat (keines: beide dunkel). */
function truhe(auf?: 0 | 1): Ebenen {
  const b = new Blatt(134, 78, 5, -65, -64);
  kasten(b);
  deckel(b);
  for (const nr of [0, 1] as const) schloss(b, nr, auf === nr);
  const e = fertig(b), g = new Glut(e);
  for (const [x, y] of SCHLOSS) g.eigen((u, v) => 0.24 * klemme((11.4 - Math.hypot(u - x, v - y)) / 1.5), [1, 0.95, 0.85]);
  g.eigenGold(1, -K, 26, 0.2);
  if (auf !== undefined) schlossglut(g, auf);
  return e;
}

/** Münzberg über die ganze Breite, darin Edelsteine, ein Kelch und eine Krone. */
function schatz(b: Blatt): void {
  const y = -K, hoch = (x: number) => 17 * (1 - Math.abs(x / B) ** 2.4) + 2 * Math.sin(x * 0.2);
  b.form(kurve([[-B + 2, y + 3, 1], [-30, y - hoch(-30) + 3], [0, y - hoch(0) + 3], [30, y - hoch(30) + 3], [B + 2, y + 1, 1]]), { f: hex('#a9691c'), rund: 6, ao: 0.4, glanz: 0.6 });
  for (let i = 0; i < 190; i++) {
    const x = (hash2(i, 1) * 2 - 1) * (B - 2) + 1, v = y + 1.8 - hash2(i, 2) * hoch(x);
    b.form(oval(x, v, 3.2, 1 + 1.7 * hash2(i, 4), (hash2(i, 3) - 0.5) * 1.4, 14), { f: mix3(GOLD_D, GOLD_H, 0.25 + 0.75 * hash2(i, 5)), rund: 0.9, ao: 0.55, aoR: 1, glanz: 1 });
  }
  for (const [x, dy, f, s] of [[-32, -5, '#4cb46a', 3], [-17, -13, '#d3283c', 3.6], [15, -13.6, '#3c78e0', 3.6], [31, -6.4, '#5fd8ee', 3.4], [3, -4, '#b04ad0', 3]] as [number, number, string, number][]) {
    b.form(lage(x, y + dy, 0.3, s).li([[-1, 0.1], [-0.55, -0.8], [0.55, -0.8], [1, 0.1], [0, 1]]), { f: (u) => mix3(hex(f), [1, 1, 1], u < x ? 0.05 : 0.4), rund: 0.8, ao: 0.5, aoR: 1, glanz: 1 });
  }
  const l = lage(0, y - 18.6, -0.12, 1.1);
  b.form(kurve(l.pt([[-6.6, 4.6, 1], [-8.4, -5, 1], [-3.6, -0.2, 1], [0, -7.6, 1], [3.6, -0.2, 1], [8.4, -5, 1], [6.6, 4.6, 1]] as Pt[]), true, 3), { f: (x) => mix3(GOLD, GOLD_H, klemme(0.5 - x / 12)), rund: 2, ao: 0.7, aoR: 1.6, glanz: 1 });
  b.strich(l.gl([[0, 1.8, 1.4], [0.1, 1.8, 1.4]]), hex('#c01c2e'), { glanz: 1 });
}

function offen(): Ebenen {
  const b = new Blatt(150, 118, 5, -73, -102), y = -K, h = 30, innen = (x: number, v: number): RGB => mix3(hex('#5a3a25'), hex('#24160f'), klemme((v + 64) / 34 + 0.1 * Math.sin(x)));
  b.form(kurve([[-B + 4, y - 2, 1], [-B + 1, y - h * 0.8], [-B + 10, y - h - 5], [4, y - h - 8], [B - 1, y - h - 5], [B + 9, y - h * 0.8], [B + 7, y - 4, 1]]), { f: EICHE, rund: 4, win: 0 });
  b.form(kurve([[-B + 7, y - 2, 1], [-B + 5, y - h * 0.74], [-B + 13, y - h - 1.4], [4, y - h - 4], [B - 4, y - h - 1.4], [B + 5, y - h * 0.74], [B + 4, y - 4, 1]]), { f: innen, rund: 8, flach: -1, ao: 0.4, aoR: 2, lk: 0.8, win: 1.57 });
  for (const x of [-26, -11, 19, 34]) b.wulst(glied([[x, y - 4, 0.6], [x + 0.4, y - h, 0.6]]), -1.2, 0.8, -0.6);
  messing(b, [[4, y - 6, 2.6], [4.2, y - h * 0.7, 2.6], [4.4, y - h - 6.6, 2.4]]);
  schatz(b);
  kasten(b);
  b.form(glied([[-B - 1, y + 0.6, 1.8], [0, y + 1.2, 1.8], [B + 1, y + 0.6, 1.8]]), { f: EISEN, rund: 1.5, ao: 0.6, aoR: 2, glanz: 0.6, win: 0 });
  for (const nr of [0, 1] as const) schloss(b, nr, true);
  const e = fertig(b), g = new Glut(e);
  g.eigenGold(1, y - 18, 48, 0.55).eigen((x, v) => 0.42 * Math.max(0, 1 - Math.hypot((x - 2) * 0.7, v - y + 12) / 38), [1, 0.86, 0.52]);
  g.schein(2, y - 10, 60, GLUT_GOLD, 0.36, 1.6, 0.8);
  for (const [x, v, r, k] of [[-17, y - 15, 9, 0.9], [15, y - 16, 10, 1], [31, y - 8, 7, 0.7], [1, y - 26, 8, 0.8]]) g.stern(x, v, r, k);
  for (const nr of [0, 1] as const) schlossglut(g, nr, 0.6);
  for (let i = 0; i < 24; i++) g.strich((hash2(i, 31) - 0.5) * 84, y - 18 - hash2(i, 32) * 38, -1.57, 1.3 + hash2(i, 33), 0.8, [1, 0.8, 0.4], 0.85 * (1 - hash2(i, 32) * 0.6), i, { form: 2, var: 0 });
  return e;
}

const SCHLOESSER: Record<string, P2> = { links: SCHLOSS[0], rechts: SCHLOSS[1] };
export const doppeltruhen: Stueck[] = [
  stueck('objekte/doppel-truhe', { zu: still(() => truhe(), SCHLOESSER), links: still(() => truhe(0), { ...SCHLOESSER, licht: SCHLOSS[0] }), rechts: still(() => truhe(1), { ...SCHLOESSER, licht: SCHLOSS[1] }) }),
  stueck('objekte/doppel-truhe-offen', { idle: still(offen, { licht: [2, -42] }) }),
];
