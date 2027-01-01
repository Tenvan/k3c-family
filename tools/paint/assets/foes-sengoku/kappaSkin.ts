// Haut des Kappa: nasses Flussgrün mit dunklen Flecken, heller Bauch.
import { fbm, glatt, hex, klemme, mix3 } from '../../core';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const HAUT = hex('#5fa04c');
export const HAUT_D = hex('#1c4434');
export const HAUT_H = hex('#a9d873');
export const BAUCH = hex('#e2d596');
export const BAUCH_D = hex('#8a7c48');

/** `o` bindet die Flecken an den Körper, sonst wandern sie in der Bewegung. */
export const haut = (o: P2, seed: number, k = 0): Farbe => (x, y) => {
  const u = x - o[0] + 900, v = y - o[1] + 900, f = glatt(0.56, 0.66, fbm(u / 34, v / 34, 2, seed));
  return mix3(mix3(HAUT, HAUT_H, klemme(fbm(u / 70, v / 50, 2, seed + 3) * 1.2 - 0.42)), HAUT_D, klemme(0.62 * f + k));
};
