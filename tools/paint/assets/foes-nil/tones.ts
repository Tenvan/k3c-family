// Farben und Oberflächen vom Nil: Gold, Lapis, Türkis, Karneol, altes Leinen, Sandstein und Haut.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const GOLD = hex('#e0aa42');
export const GOLD_D = hex('#7c4d1c');
export const GOLD_H = hex('#ffe9a8');
export const LAPIS = hex('#2f5fb0');
export const LAPIS_D = hex('#182c5c');
export const TUERKIS = hex('#2fb3a6');
export const KARNEOL = hex('#c2482c');
export const BRONZE = hex('#dca050');
export const BRONZE_D = hex('#8a4e24');
export const LEINEN = hex('#dcc48f');
export const LEINEN_H = hex('#f6e6bd');
export const LEINEN_D = hex('#94744a');
export const FUGE = hex('#3c2c22');
export const HOHL = hex('#0e080c');
export const ZAHN = hex('#ece0bc');

/** Zwei Töne in Flecken; das Muster hängt am Punkt o, damit es mit dem Körperteil wandert. */
export const fleck = (a: RGB, d: RGB, s: number, seed: number, o: P2): Farbe => (x, y) => mix3(a, d, klemme(fbm((x - o[0]) / s + 40, (y - o[1]) / s + 40, 3, seed) * 1.8 - 0.42));
export const gold = (seed: number, o: P2): Farbe => (x, y) => mix3(GOLD, GOLD_D, klemme(fbm((x - o[0]) / 30 + 40, (y - o[1]) / 22 + 40, 3, seed) * 1.7 - 0.55));
export const bronze = (seed: number, o: P2): Farbe => (x, y) => mix3(BRONZE, BRONZE_D, klemme(fbm((x - o[0]) / 28 + 40, (y - o[1]) / 28 + 40, 3, seed) * 1.7 - 0.5));
/** Gewebe: weiche Flecken, darüber ein feiner senkrechter Faden. */
export const leinen = (seed: number, o: P2, a: RGB = LEINEN_H, d: RGB = LEINEN_D): Farbe => (x, y) => mix3(d, a, klemme(0.28 + fbm((x - o[0]) / 36 + 40, (y - o[1]) / 90 + 40, 3, seed) * 1.15));
export const zeile = (von: number, bis: number, n: number) => Array.from({ length: n }, (_v, i) => von + ((bis - von) * i) / (n - 1));
