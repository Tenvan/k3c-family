// Der lose Kupferbrocken der Mine: ein kleiner Fund neben den großen Abbauorten (`veins-*`). Glanzpunkte sagen aus der Ferne: Hier gibt es etwas zu holen.
import { Blatt, hex, klemme, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, still, stueck } from '../things/common';
import { gang, glanzpunkte, Glut, haufen, klumpen, splitter, toene } from './common';

const KUPFER = toene('#c26a35', '#74331a', '#ffb679'), PATINA = toene('#4f9c86', '#2c6257', '#8fd8bd'), BRAUNFELS = toene('#6a5f58', '#3a3330', '#93857a');

const GANG: Gl[] = [[-26, -14, 2.4], [-10, -21, 5], [8, -17, 5], [26, -12, 2]];
const FUNKEN = [[-15, -27, 4.6], [9, -19, 5]] as const;

/** Abstand zum Gang, 0 = darin, 1 = eine Gangbreite daneben. */
function neben(x: number, y: number): number {
  let n = 9;
  for (let i = 1; i < GANG.length; i++) {
    const [a, c] = [GANG[i - 1], GANG[i]], dx = c[0] - a[0], dy = c[1] - a[1], t = klemme(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)), w = a[2] + (c[2] - a[2]) * t;
    n = Math.min(n, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / w - 1);
  }
  return klemme(n);
}

/** Klein, rund, drei blanke Klumpen; der Gang leuchtet schwach nach. */
function erzbrocken(): Ebenen {
  const b = new Blatt(82, 58, 5, -41, -48);
  haufen(b, [[15, 2, 32, 25, 14, 263], [-6, 3, 48, 38, 18, 268]], BRAUNFELS);
  gang(b, GANG, KUPFER, 61, 0.8);
  for (const [x, y, s] of [[-13, -22, 13], [6, -14, 14], [18, -17, 9]]) klumpen(b, x, y, s, KUPFER, Math.round(x + s * 7), 1);
  klumpen(b, -3, -8, 6, PATINA, 71, 0.4);
  splitter(b, 5, 30, 33, KUPFER, BRAUNFELS);
  const e = fertig(b), g = new Glut(e);
  g.eigen((x, y) => 0.5 * Math.max(1 - neben(x, y), ...FUNKEN.map(([u, v, r]) => klemme(1.4 - Math.hypot(x - u, y - v) / (r * 3)))), [1, 1, 1]);
  glanzpunkte(g, FUNKEN, hex('#ffd9a4'), 0.95);
  return e;
}

export const erz: Stueck = stueck('objekte/erzbrocken', { idle: still(erzbrocken) });
