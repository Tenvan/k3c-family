// Kopf des Eisenkäfers: kleiner Panzerkopf mit Fühlern und zwei gewaltigen Stahlzangen.
import { glied, kurve, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { wedel, type Gerippe } from './beetlePose';
import { glut } from './ember';
import { eisen, kante, niete, platte, STAHL } from './iron';

/** Zange im eigenen Kreuz: Sichel nach vorn, innen zwei Zähne. `s` = 1 krümmt nach unten (obere), -1 nach oben (untere). */
const SICHEL: Pt[] = [[-10, -34, 1], [90, -62], [200, -46], [282, 16], [306, 92, 1], [250, 50], [206, 26], [190, 62, 1], [160, 18], [128, 12], [108, 46, 1], [84, 10], [-6, 34, 1]];
function zange(b: Fellblatt, K: Abb, s: number, lk: number, hell: number): void {
  const f = eisen(STAHL, K(120, 0), hell * 1.25);
  b.form(kurve(F(SICHEL.map(([x, y, e]) => [x, y * s, e] as Pt), K)), { f, rund: 22, flach: 1.2, lk, ao: 0.6, aoR: 14, glanz: 1.1, win: 0.2 });
  // Geschliffener Rücken und dunkle Hohlkehle
  b.haar(G([[40, -46 * s, 3], [130, -50 * s, 8], [220, -30 * s, 8], [284, 26 * s, 5], [304, 84 * s, 1]], K), STAHL.hell, STAHL.hell, { deck: 0.9, nk: 0.5, lk, glanz: 1.4, fein: 0.7 });
  b.haar(G([[10, 4 * s, 4], [100, -16 * s, 9], [190, -6 * s, 8], [262, 30 * s, 2]], K), STAHL.tief, STAHL.tief, { deck: 0.7, nk: 0.5, lk: lk * 0.8, fein: 0.6 });
}
/** Drehpunkte der Zangen im Kopfkreuz; `auf` in Grad. */
const zangenkreuz = (g: Gerippe, oben: boolean): Abb => {
  const auf = g.o.zange * 34, [x, y] = oben ? [96, -22] : [90, 44], w = oben ? -auf - 4 : auf * 0.85 + 2;
  return kreuz(g.kopf(x, y), g.o.neig + g.o.kopf + w);
};
/** Spitze der oberen Zange: Dort trifft der Biss. */
export const zangenspitze = (g: Gerippe): P2 => zangenkreuz(g, true)(300, 80);
export const auge = (g: Gerippe): P2 => g.kopf(56, -48);

function fuehler(b: Fellblatt, g: Gerippe, i: number, lk: number): void {
  const w = wedel(g.o, i), A = kreuz(g.kopf(70 - i * 20, -92), g.o.neig + g.o.kopf * 0.5 + w - i * 14), z: Gl[] = [[0, 0, 11], [60, -84, 9], [150, -120, 8], [236, -100, 7], [288, -60, 11]];
  b.form(glied(G(z, A)), { f: eisen(STAHL, A(0, 0), lk), rund: 8, lk, ao: 0.2, aoR: 8, glanz: 0.6 });
}

export function kopf(b: Fellblatt, g: Gerippe): void {
  const K = g.kopf, f = eisen(STAHL, K(0, 0), 0.7);
  fuehler(b, g, 1, 0.6);
  zange(b, zangenkreuz(g, false), -1, 0.75, 0.8);
  // Rachen zwischen den Zangen
  platte(b, K, [[40, -40], [118, -24], [124, 40], [40, 66]], { f: glut(0.36 + 0.24 * g.o.zange), rund: 14, lk: 0.5, glanz: 0 });
  platte(b, K, [[-90, 60], [-96, -60], [-40, -118], [44, -112], [104, -64], [116, -8, 1], [70, 22], [50, 78], [-20, 94]], { f, rund: 50, glanz: 0.7, win: 0.7 });
  b.wulst(glied(G([[-30, -92, 10], [40, -84, 14], [98, -40, 9]], K)), 0.9, 12, 0.18);
  // Brauengrat über dem Auge und Backenkante
  kante(b, K, [[-40, -96, 4], [36, -92, 9], [106, -50, 5]], STAHL, 0.9);
  kante(b, K, [[-20, 84, 3], [44, 66, 7], [66, 20, 4]], STAHL, 0.6);
  b.feinform(glied(G([[24, -52, 13], [58, -46, 19], [88, -30, 9]], K)) as P2[], { f: [0.06, 0.05, 0.07], rund: 8, ao: 0.3, aoR: 10, lk: 0.5 });
  zange(b, zangenkreuz(g, true), 1, 1, 1);
  niete(b, zangenkreuz(g, true)(10, 0), 17, STAHL);
  fuehler(b, g, 0, 1);
}
