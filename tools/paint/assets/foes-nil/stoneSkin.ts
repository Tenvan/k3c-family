// Sandstein der lebenden Statue: behauene Blöcke mit Schichten, Scharten und Resten von Bemalung; dazu die türkise Glut in den Rissen.
import { fbm, glied, hex, klemme, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { F, G, type Abb, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { aufrauen } from '../foes-cave/trollSkin';

const STEIN = hex('#d8b27c');
const STEIN_D = hex('#94683f');
const STEIN_H = hex('#f8e2b2');
const FERN = hex('#4a3a3c');
export const SPALT = hex('#1c1216');
export const GLUT: RGB = [0.1, 0.95, 0.88];
const GLUT_H: RGB = [0.8, 1.15, 1.08];

/** Sandstein: warme Flecken, waagerechte Schichten, feines Korn. Ferne Blöcke sind dunkler und kühler. */
export const sandstein = ([ox, oy]: P2, lk = 1, hell = 0): Farbe => (x, y): RGB => {
  const X = x - ox + 900, Y = y - oy + 900, n = fbm(X / 80, Y / 60, 3, 4), s = fbm(X / 130, Y / 11, 2, 9), k = 0.86 + 0.28 * fbm(X / 7, Y / 7, 2, 12);
  const f = mix3(mix3(STEIN, STEIN_D, klemme(n * 1.5 - 0.35 + (s - 0.5) * 0.8)), STEIN_H, klemme((s - 0.6) * 2.2 + hell)), g = lk > 0.8 ? f : mix3(f, FERN, 0.42);
  return [g[0] * k, g[1] * k, g[2] * k];
};

export interface Block { K: Abb; lk: number; rund?: number; win?: number; hell?: number; rau?: number }
/** Behauener Block: flache Seiten, gebrochene Kante oben hell. Die Punkte mit Ecke 1 bleiben scharf. */
export function block(b: Fellblatt, p: Pt[], o: Block): void {
  const c = o.K(0, 0);
  b.form(kurve(F(p, o.K), true, 4), { f: sandstein(c, o.lk, o.hell), rund: o.rund ?? 26, lk: o.lk, ao: 0.75, aoR: 20, flach: 0.55, win: o.win ?? 0.1 });
  aufrauen(b, c, o.rau ?? 0.45);
}
/** Helle Bruchkante. */
export const kante = (b: Fellblatt, p: Gl[], K: Abb, lk = 1) => b.haar(G(p, K), STEIN_H, STEIN_H, { deck: lk > 0.8 ? 0.75 : 0.35, nk: 0.4, lk, n: [-0.2, -0.7] });
/** Eingemeißelte Linie: dunkle Furche, darunter ein heller Grat. */
export function furche(b: Fellblatt, p: Gl[], K: Abb, k = 1): void {
  b.wulst(glied(G(p, K)), -k, 6, -0.42 * k);
  b.wulst(glied(G(p.map(([x, y, w]) => [x + 2, y + w * 1.5 + 2, w * 0.8] as Gl), K)), 0.6 * k, 6, 0.14 * k);
}
/** Scharten an der Oberfläche. */
export function scharten(b: Fellblatt, K: Abb, [x0, y0, x1, y1]: [number, number, number, number], n: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), l = 8 + 16 * r(), w = r() * 6.3;
    furche(b, [[x, y, 2], [x + Math.cos(w) * l, y + Math.sin(w) * l, 4], [x + Math.cos(w + 0.6) * l * 1.8, y + Math.sin(w + 0.6) * l * 1.8, 1.5]], K, 0.7);
  }
}

/** Dunkler Spalt unter der Glut. */
export function spalt(b: Fellblatt, p: Gl[]): void {
  b.wulst(glied(p.map(([x, y, w]) => [x - 1, y - w * 0.5, w * 2] as Gl)), -0.9, 9, -0.4);
  b.strich(p.map(([x, y, w]) => [x, y, w * 1.25 + 1.5] as Gl), hex('#0f6f6c'), { ao: 0.3, aoR: 5, lk: 0.9 });
  b.strich(p.map(([x, y, w]) => [x, y, w * 0.6] as Gl), hex('#7ef0e2'), { lk: 1.2 });
}
/** Türkise Glut im Spalt. */
export function spaltglut(l: Glut, p: Gl[], k: number): void {
  if (k < 0.01) return;
  const breit = Math.max(...p.map((q) => q[2]));
  l.zug(p.map(([x, y, w]) => [x, y, w * 1.5 + 4]), (_t, rand) => [GLUT, 0.5 * k * (1 - 0.7 * rand)]);
  l.zug(p.map(([x, y, w]) => [x, y, w * 0.7]), (_t, rand) => [mix3(GLUT_H, GLUT, klemme(rand)), 0.55 * k]);
  for (let i = 1; i < p.length; i += 3) l.schein([p[i][0], p[i][1]], breit * 5 + 46, GLUT, 0.05 * k * (0.4 + p[i][2] / breit));
}
