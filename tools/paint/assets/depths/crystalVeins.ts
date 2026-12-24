// Kristalladern in Eisblau, gedämpftem Violett und Grün: ein aufgebrochener dunkler Fels, aus dem dicht gepackte Kristalle strahlen.
// Der warme, dunkle Stein und der helle Kern trennen sie von den kühlen Prismen der Landschaft.
import { Blatt, glied, hex, type Ebenen, type RGB, type Stueck } from '../../core';
import { fertig, still, stueck } from '../things/common';
import { glanzpunkte, Glut, haufen, innenlicht, kristall, splitter, toene, verdecke, type Edelstein, type Klotz, type Kristall } from './common';

const WARMFELS = toene('#5d5458', '#2f2a30', '#867a7c');
const HINTEN: Klotz[] = [[-30, 2, 58, 60, 16, 271], [32, 2, 56, 54, 16, 275]], VORN: Klotz[] = [[-38, 6, 44, 32, 14, 281], [38, 6, 46, 24, 14, 284], [4, 8, 38, 13, 13, 288]];
/** Strauß: der höchste steht links der Mitte, nach rechts fallen sie ungleich ab; hinten zuerst. */
const STRAUSS: Kristall[] = [[-30, -14, 58, 18, -0.6, 1], [30, -12, 44, 15, 0.92, 2], [12, -14, 84, 22, 0.3, 3], [-9, -12, 100, 28, -0.1, 5], [-36, -8, 30, 12, -1.05, 6], [26, -10, 58, 17, 0.52, 4], [-22, -8, 44, 14, -0.34, 8], [9, -7, 47, 16, 0.12, 9], [-6, -3, 26, 10, -0.28, 10], [24, -4, 25, 9, 0.3, 11]];

const BLAU: Edelstein = { toene: toene('#54bfe0', '#175a8c', '#dff9ff'), licht: hex('#5fd6ff') };
const VIOLETT: Edelstein = { toene: toene('#8f83c4', '#4a3f7c', '#e2dcf7'), licht: hex('#8d86e0') };
const GRUEN: Edelstein = { toene: toene('#58c08e', '#1d6650', '#dcfbe8'), licht: hex('#58e09c') };

function ader(stein: Edelstein, funkel: RGB): Ebenen {
  const b = new Blatt(140, 126, 5, -70, -114);
  haufen(b, HINTEN, WARMFELS);
  b.form(glied([[-34, -10, 12], [0, -14, 17], [34, -10, 12]]), { f: hex('#16141a'), lk: 0.3, rund: 6 });
  for (const k of STRAUSS) kristall(b, k, stein);
  const vorher = b.alb.slice();
  haufen(b, VORN, WARMFELS);
  splitter(b, 9, 56, 43, stein.toene, WARMFELS);
  const e = fertig(b), g = new Glut(e);
  for (const k of STRAUSS) innenlicht(g, k, stein, 0.62);
  verdecke(g, e, b, vorher);
  g.eigen((_x, y) => (y < -18 ? 0.22 : 0.05), [1, 1, 1]);
  glanzpunkte(g, [[-19, -111, 6.4], [36, -93, 4.4], [-62, -62, 3.6]], funkel, 0.8);
  return e;
}

export const kristalladern: Stueck[] = [
  stueck('objekte/ader-kristall', { idle: still(() => ader(BLAU, [0.9, 1, 1])) }),
  stueck('objekte/ader-kristall-violett', { idle: still(() => ader(VIOLETT, [0.9, 0.9, 1])) }),
  stueck('objekte/ader-kristall-gruen', { idle: still(() => ader(GRUEN, [0.88, 1, 0.94])) }),
];
