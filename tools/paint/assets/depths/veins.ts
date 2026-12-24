// Adern in Stein, Kupfer und Eisen und der lose Kupferbrocken. Jede hat ihr eigenes Zeichen: helle Quarzbänder mit gebrochenen Quadern,
// warmes Kupfer mit Grünspan, kalter Metallglanz mit Rost. Feine Glanzpunkte sagen aus der Ferne: Hier gibt es etwas zu holen.
import { Blatt, fbm, hex, klemme, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { fertig, still, stueck, type P2 } from '../things/common';
import { brocken, riss } from '../things/rock';
import { gang, glanzpunkte, Glut, haufen, klumpen, splitter, toene, type Klotz } from './common';

const QUARZ = toene('#dcd2b8', '#968c78', '#fff6da'), KUPFER = toene('#c26a35', '#74331a', '#ffb679'), PATINA = toene('#4f9c86', '#2c6257', '#8fd8bd');
const EISEN = toene('#8392a3', '#3f4a59', '#dfe9f2'), ROST = toene('#7d4630', '#4a2a20', '#ab6a48');
const BRAUNFELS = toene('#6a5f58', '#3a3330', '#93857a'), EISENFELS = toene('#565560', '#2e2e38', '#7f7e8a');

type Punkt = readonly [x: number, y: number, r: number];
/** Abstand zu einem Gang, 0 = darin, 1 = eine Gangbreite daneben. */
function neben(p: readonly Gl[], x: number, y: number): number {
  let n = 9;
  for (let i = 1; i < p.length; i++) {
    const [a, c] = [p[i - 1], p[i]], dx = c[0] - a[0], dy = c[1] - a[1], t = klemme(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)), w = a[2] + (c[2] - a[2]) * t;
    n = Math.min(n, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / w - 1);
  }
  return klemme(n);
}

/** Backt das Blatt. Der Stoff leuchtet entlang seiner Gänge schwach nach und trägt Glanzpunkte: So findet man ihn auch im Schatten. */
function leuchte(b: Blatt, gaenge: readonly Gl[][], liste: readonly Punkt[], c: string, eigen: number): Ebenen {
  const e = fertig(b), g = new Glut(e);
  g.eigen((x, y) => eigen * Math.max(1 - Math.min(...gaenge.map((p) => neben(p, x, y))), ...liste.map(([u, v, r]) => klemme(1.4 - Math.hypot(x - u, y - v) / (r * 3)))), [1, 1, 1]);
  glanzpunkte(g, liste, hex(c), 0.95);
  return e;
}
const blatt = () => new Blatt(136, 122, 5, -68, -110);

/** Behauener Quader aus der hellen Schicht. */
const quader = (b: Blatt, [x, y, w, h, seed]: readonly number[]) =>
  brocken(b, { x, y, b: w, h, n: 7, seed, f: (u, v) => QUARZ[0].map((c) => c * (0.78 + 0.3 * fbm(u / 6, v / 5, 3, seed))) as RGB, rauh: 0.25, grat: 1.3 });

const STEINBLOECKE: Klotz[] = [[26, 2, 62, 76, 18, 204], [-14, 3, 86, 98, 24, 211], [32, 5, 40, 40, 15, 218]];
const QUARZBAENDER: Gl[][] = [[[-54, -58, 4], [-30, -66, 7], [-6, -62, 6], [18, -72, 5], [44, -66, 2]], [[-56, -28, 5], [-32, -36, 8], [-4, -31, 7], [22, -40, 5], [46, -32, 3]], [[-34, -88, 1.6], [-14, -84, 3], [10, -88, 1.6]]];
const STEINRISSE: P2[][] = [[[-20, -96], [-17, -80], [-24, -68]], [[6, -60], [2, -48], [8, -36], [3, -12]], [[34, -36], [30, -22], [36, -8]]];
function aderStein(): Ebenen {
  const b = blatt();
  haufen(b, STEINBLOECKE);
  QUARZBAENDER.forEach((p, i) => gang(b, p, QUARZ, 31 + i, 0.35));
  for (const p of STEINRISSE) riss(b, p, 1.2);
  for (const q of [[-46, 6, 26, 19, 5], [-22, 8, 20, 13, 8], [50, 7, 22, 16, 9]]) quader(b, q);
  splitter(b, 8, 56, 3, QUARZ);
  return leuchte(b, QUARZBAENDER, [[-28, -68, 6], [18, -42, 5], [-48, -8, 4.4]], '#fff3cf', 0.3);
}

/** Läufe von Rost oder Grünspan unter einem Gang: x, y, Länge. */
function laeufe(b: Blatt, liste: readonly (readonly [number, number, number])[], [f, , h]: ReturnType<typeof toene>): void {
  for (const [x, y, l] of liste) for (let i = -2; i <= 2; i++) {
    const q = l * (1 - 0.21 * Math.abs(i));
    b.strich([[x + i * 2.8, y, 2], [x + i * 3, y + q * 0.5, 1.5], [x + i * 3.1, y + q, 0.3]], i % 2 ? f : h, { nur: true, a: 0.46, rund: 2 });
  }
}

const KUPFERFELS: Klotz[] = [[-26, 2, 56, 66, 17, 227], [12, 3, 92, 100, 23, 233], [-34, 5, 40, 36, 14, 236]];
const KUPFERGAENGE: Gl[][] = [[[-22, -76, 2.6], [-2, -84, 6], [20, -76, 8], [42, -84, 4]], [[-50, -34, 4], [-28, -44, 7.5], [-4, -38, 8.5], [24, -50, 8], [54, -44, 4]], [[2, -40, 5], [12, -26, 5.5], [26, -16, 4], [44, -14, 3]]];
function aderKupfer(): Ebenen {
  const b = blatt();
  haufen(b, KUPFERFELS, BRAUNFELS);
  laeufe(b, [[-30, -40, 24], [4, -78, 22], [34, -46, 26], [-6, -34, 20]], PATINA);
  KUPFERGAENGE.forEach((p, i) => gang(b, p, KUPFER, 41 + i, 0.8));
  for (const [x, y, s] of [[20, -74, 15], [-27, -42, 16], [24, -48, 18], [0, -36, 11], [44, -80, 8], [27, -16, 9]]) klumpen(b, x, y, s, KUPFER, Math.round(x * 3 + s) + 90, 1);
  for (const [x, y, s] of [[-42, -32, 8], [8, -80, 8], [40, -42, 9]]) klumpen(b, x, y, s, PATINA, Math.round(x + s * 5) + 60, 0.4);
  splitter(b, 9, 56, 13, KUPFER, BRAUNFELS);
  return leuchte(b, KUPFERGAENGE, [[18, -80, 6], [-30, -48, 5], [28, -54, 6]], '#ffd9a4', 0.5);
}

const EISENBLOECKE: Klotz[] = [[30, 2, 56, 62, 14, 244], [-10, 3, 94, 100, 17, 252], [38, 6, 34, 30, 12, 256]];
/** Schräge, harte Bänder: Eisen bricht geradliniger als Kupfer. */
const EISENBAENDER: Gl[][] = [[[-52, -44, 5], [-20, -58, 7.5], [14, -70, 7], [34, -80, 3]], [[-54, -14, 4], [-18, -29, 8], [20, -44, 8], [50, -54, 4]], [[-34, -78, 2.4], [-14, -87, 4], [4, -94, 2]]];
function aderEisen(): Ebenen {
  const b = blatt();
  haufen(b, EISENBLOECKE, EISENFELS, { rauh: 0.7 });
  laeufe(b, [[-34, -56, 32], [-4, -28, 24], [24, -50, 34], [-18, -82, 22]], ROST);
  EISENBAENDER.forEach((p, i) => gang(b, p, EISEN, 51 + i, 1));
  for (const [x, y, s] of [[-20, -56, 14], [16, -42, 16], [-40, -20, 9], [16, -70, 10]]) klumpen(b, x, y, s, EISEN, Math.round(x * 2 + s) + 95, 1);
  splitter(b, 9, 58, 23, EISEN, EISENFELS);
  return leuchte(b, EISENBAENDER, [[-23, -62, 6], [19, -49, 6.4], [14, -75, 4.4]], '#e2f1ff', 0.42);
}

const BROCKENGANG: Gl[] = [[-26, -14, 2.4], [-10, -21, 5], [8, -17, 5], [26, -12, 2]];
/** Loser Kupferbrocken: klein, rund, drei blanke Klumpen. */
function erzbrocken(): Ebenen {
  const b = new Blatt(82, 58, 5, -41, -48);
  haufen(b, [[15, 2, 32, 25, 14, 263], [-6, 3, 48, 38, 18, 268]], BRAUNFELS);
  gang(b, BROCKENGANG, KUPFER, 61, 0.8);
  for (const [x, y, s] of [[-13, -22, 13], [6, -14, 14], [18, -17, 9]]) klumpen(b, x, y, s, KUPFER, Math.round(x + s * 7), 1);
  klumpen(b, -3, -8, 6, PATINA, 71, 0.4);
  splitter(b, 5, 30, 33, KUPFER, BRAUNFELS);
  return leuchte(b, [BROCKENGANG], [[-15, -27, 4.6], [9, -19, 5]], '#ffd9a4', 0.5);
}

export const adern: Stueck[] = [stueck('objekte/ader-stein', { idle: still(aderStein) }), stueck('objekte/ader-kupfer', { idle: still(aderKupfer) }), stueck('objekte/ader-eisen', { idle: still(aderEisen) }), stueck('objekte/erzbrocken', { idle: still(erzbrocken) })];
