// Helm des Feuergeists, halb nach rechts gewandt: spitz zulaufende Maske, schwere Brauen, Atemschlitze und zwei geschwungene Hörner.
import { glied, klemme, mix3, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, TAU, type Abb, type P2 } from '../foes/rig';
import { glut } from './ember';
import { eisen, kante, platte, SCHWARZ } from './iron';
import type { Gerippe } from './spiritPose';

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN: { ort: P2; win: number; l: number }[] = [{ ort: [28, 10], win: 0.3, l: 37 }, { ort: [130, 12], win: -0.36, l: 22 }];

const HORN_N: Gl[] = [[-78, -104, 56], [-180, -154, 50], [-252, -252, 38], [-246, -368, 21], [-190, -458, 3]];
/** Das ferne Horn ist verkürzt. */
const HORN_F: Gl[] = [[118, -116, 40], [176, -160, 35], [212, -232, 26], [206, -314, 15], [176, -376, 3]];
/** Horn: an der Wurzel verkohlt, zur Spitze blank, mit wenigen Wachstumsringen und einer hellen Außenkante. */
function horn(b: Fellblatt, K: Abb, p: Gl[], lk: number): void {
  const [wx, wy] = K(p[0][0], p[0][1]), s = Math.sign(p[2][0]);
  b.feinform(glied(G(p, K), 10) as P2[], { f: (x, y) => {
    const t = klemme(Math.hypot(x - wx, y - wy) / 390);
    return mix3(SCHWARZ.tief, SCHWARZ.hell, klemme(0.1 + t * 0.7 + 0.14 * Math.sin(t * 26)));
  }, rund: 30, lk, ao: 0.5, aoR: 16, glanz: 0.9 }, 0.4);
  kante(b, K, p.map(([x, y, w], i): Gl => [x + s * w * 0.55, y + w * 0.25, [2, 8, 8, 6, 1][i]]), SCHWARZ, 0.6, lk);
}

export function helm(b: Fellblatt, g: Gerippe, K: Abb): void {
  const stahl = (k: number) => eisen(SCHWARZ, K(0, 0), k), dunkel: [number, number, number] = [0.05, 0.035, 0.05];
  horn(b, K, HORN_F, 0.75);
  // Schädelkappe mit Kamm
  platte(b, K, [[-160, 34], [-160, -70], [-86, -162], [36, -186], [130, -146], [172, -56], [166, 30]], { f: stahl(1.05), rund: 70, win: 0.3 });
  kante(b, K, [[-120, -106, 3], [-30, -152, 9], [60, -166, 9], [134, -124, 4]], SCHWARZ, 0.8);
  // Maske: nahe Wange breit, die ferne schmal; am Kinn spitz
  platte(b, K, [[88, -20, 1], [168, -20], [170, 60], [132, 160], [92, 236, 1]], { f: stahl(0.72), rund: 36, ao: 0.4, win: 1.2 });
  platte(b, K, [[-160, -10, 1], [-150, 82], [-92, 156], [0, 210], [86, 240, 1], [96, 100], [88, -20, 1]], { f: stahl(1), rund: 54, ao: 0.5, win: 1.2 });
  // Augenhöhlen
  b.feinform(glied(G([[-34, -14, 12], [26, 10, 28], [76, 34, 10]], K)) as P2[], { f: dunkel, rund: 10, ao: 0, lk: 0.4 });
  b.feinform(glied(G([[164, -10, 9], [130, 12, 21], [104, 34, 8]], K)) as P2[], { f: dunkel, rund: 10, ao: 0, lk: 0.4 });
  // Brauen: ein V aus dickem Stahl
  for (const p of [[[-150, -76, 1], [-40, -58], [90, 6, 1], [86, 40, 1], [-10, -8], [-140, -26, 1]], [[182, -62, 1], [150, -50], [90, 6, 1], [96, 40, 1], [136, -4], [180, -20, 1]]] as Pt[][]) platte(b, K, p, { f: stahl(1.45), rund: 17, aoR: 14, glanz: 1 });
  // Nasengrat, dahinter glühen die Atemschlitze
  kante(b, K, [[90, 44, 5], [97, 130, 9], [88, 226, 3]], SCHWARZ, 0.85);
  for (const [x, y, l] of [[-24, 104, 46], [20, 112, 58], [60, 116, 62], [122, 106, 46]]) b.feinform(glied(G([[x, y, 8], [x + 5, y + l, 6]], K)) as P2[], { f: glut(0.58 + 0.06 * Math.sin(g.o.ph * TAU + x)), rund: 4, ao: 0.5, aoR: 7, lk: 0.5 }, 0.9);
  // Kieferkante
  kante(b, K, [[-156, 10, 5], [-146, 84, 9], [-88, 154, 9], [8, 210, 5]], SCHWARZ, 0.9);
  horn(b, K, HORN_N, 1);
}
