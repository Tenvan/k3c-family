// Farben der Gegner eigener Welten: Rom in Britannien, Moor, Nil.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const ROT = hex('#a02a24');
export const ROT_D = hex('#4a1218');
export const ROT_H = hex('#cf5a3c');
export const STAHL = hex('#9298a2');
export const STAHL_D = hex('#454853');
export const BRONZE = hex('#b98442');
export const BRONZE_D = hex('#5c3a20');
export const LEDER = hex('#6e4428');
export const LEDER_D = hex('#331e16');
export const BLASS = hex('#a08a80');
export const BLASS_D = hex('#54434a');

export const LEINEN = hex('#dcc48f');
export const LEINEN_H = hex('#f6e6bd');
export const LEINEN_D = hex('#94744a');
export const FUGE = hex('#3c2c22');
export const GOLD = hex('#d9a23c');
export const GOLD_D = hex('#74491c');
export const LAPIS = hex('#2f5c9e');

export const IRRLICHT = hex('#5fe6a4');
export const IRRKERN: RGB = [0.9, 1.0, 0.86];

/** Getriebenes Metall: ruhiger Grundton mit langen, hellen Putzspuren. */
export const blech = (a: RGB, d: RGB, seed: number, o: P2): Farbe => (x, y) => mix3(d, a, klemme(0.35 + fbm((x - o[0]) / 44 + 40, (y - o[1]) / 30 + 40, 3, seed) * 0.9));
/** Gewebtes Tuch: weiche Flecken und ein feiner, senkrechter Faden. */
export const tuch = (a: RGB, d: RGB, seed: number, o: P2): Farbe => (x, y) => mix3(d, a, klemme(0.15 + fbm((x - o[0]) / 36 + 40, (y - o[1]) / 90 + 40, 3, seed) * 1.25));
