// Farben der Gegner Britanniens: Loden und Leder aus Sherwood, Sachsenwolle, Grabbronze, Moos; dazu Karotuch, das am Körper hängt.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import { MOOS, MOOS_D, MOOS_H } from '../foes-worlds/bogHead';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export { MOOS, MOOS_D, MOOS_H };
export const DUNKEL: RGB = [0.05, 0.03, 0.06];
export const BLASS = hex('#b79c8c');
export const BLASS_D = hex('#5f4a4c');
export const LEDER = hex('#8a5a34');
export const LEDER_D = hex('#3c2418');
export const EISEN = hex('#a3abb6');
export const EISEN_D = hex('#4a505c');
export const MESSING = hex('#dba648');
export const MESSING_D = hex('#7a4e20');
export const BRONZE = hex('#c88a3e');
export const BRONZE_D = hex('#6a4220');
export const PATINA = hex('#5f9c86');
export const GOLD = hex('#f0bf4a');
export const GOLD_D = hex('#8f5c1c');

/** Farben eines Karotuchs: Grund, breite Streifen, feine helle Linie. */
export interface Karo { grund: RGB; streif: RGB; linie: RGB }
/** Karotuch: breite Streifen in beide Richtungen, wo sie sich treffen, am dunkelsten. `win` = Drehung des Musters in Grad, `s` = Abstand der Streifen. */
export const karo = (k: Karo, [ox, oy]: P2, win = 0, s = 62): Farbe => {
  const c = Math.cos((win * Math.PI) / 180), q = Math.sin((win * Math.PI) / 180), rest = (v: number) => (((v % s) + s) % s) / s;
  return (x, y) => {
    const u = rest((x - ox) * c + (y - oy) * q), v = rest(-(x - ox) * q + (y - oy) * c), streif = (u < 0.42 ? 0.5 : 0) + (v < 0.42 ? 0.5 : 0);
    const hell = (u > 0.66 && u < 0.78) || (v > 0.66 && v < 0.78) ? 0.75 : 0, schmutz = fbm((x - ox) / 40 + 30, (y - oy) / 60 + 30, 3, 12);
    return mix3(mix3(mix3(k.grund, k.streif, streif), k.linie, hell), DUNKEL, klemme(schmutz * 1.1 - 0.32) * 0.6);
  };
};

/** Bronze aus dem Grab: blank, wo etwas scheuert, in den Flecken grün angelaufen. */
export const grabbronze = ([ox, oy]: P2, s = 30, gruen = 0.5): Farbe => (x, y) => {
  const n = fbm((x - ox) / s + 40, (y - oy) / s + 40, 3, 15), m = fbm((x - ox) / (s * 1.7) + 70, (y - oy) / (s * 1.7) + 70, 3, 18);
  return mix3(mix3(BRONZE, BRONZE_D, klemme(n * 1.8 - 0.55)), PATINA, klemme((m - 0.62 + gruen * 0.3) * 4) * 0.8);
};
