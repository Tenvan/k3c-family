// Haut des Krokodils: Schuppen in versetzten Reihen, gelber Bauch, Hornzacken auf Rücken und Schwanz.
import { fbm, glied, hex, klemme, mix3, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { zwischen, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const GRUEN = hex('#7fac52');
export const GRUEN_D = hex('#41693a');
const GRUEN_T = hex('#1e3626');
const HELL = hex('#d9cf8a');
const HELL_D = hex('#8d8a4a');

/** Schuppen: versetzte Reihen mit dunkler Fuge, darunter große Flecken. */
export const schuppen = ([ox, oy]: P2, lk: number, gr = 23): Farbe => (x, y): RGB => {
  const X = (x - ox) / gr + 200, Y = (y - oy) / (gr * 0.78) + 200, z = Math.floor(Y), u = X + (z % 2) * 0.5, a = u - Math.floor(u) - 0.5, c = Y - z - 0.5, d = Math.sqrt(a * a * 1.1 + (c + 0.12) ** 2), rand = klemme((d - 0.34) * 6);
  const grund = mix3(GRUEN, GRUEN_D, klemme(fbm((x - ox) / 70 + 40, (y - oy) / 70 + 40, 3, 7) * 1.9 - 0.5)), f = mix3(mix3(grund, hex('#a9c26a'), klemme(0.3 - d) * 1.5), GRUEN_T, rand * 0.72);
  return lk > 0.9 ? f : mix3(f, hex('#15251f'), 0.35);
};
export const BAUCH = ([ox, oy]: P2): Farbe => (x, y) => mix3(HELL, HELL_D, klemme(fbm((x - ox) / 40 + 40, (y - oy) / 24 + 40, 3, 9) * 1.7 - 0.45));

/** Hornzacke mit breiter Wurzel. */
export function zacke(b: Fellblatt, wurzel: P2, spitze: P2, w: number, lk = 1): void {
  b.form(glied([[...wurzel, w], [...zwischen(wurzel, spitze, 0.5), w * 0.62], [...spitze, 1.5]]), { f: (x, y) => mix3(GRUEN_D, hex('#a3b56a'), klemme(0.25 + Math.hypot(x - wurzel[0], y - wurzel[1]) / 60)), rund: w * 0.8, lk, ao: 0.5, aoR: 8, win: Math.atan2(spitze[1] - wurzel[1], spitze[0] - wurzel[0]) });
}
