// Farben und Stoffe der Gegner von Sengoku: Lack, Stroh, geflicktes Tuch, Oni- und Kappahaut. Dazu die Glut der Yokai.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const LACK = hex('#2b2632');
export const LACK_D = hex('#0e0b12');
export const ROT = hex('#b32b2b');
export const ROT_D = hex('#4c1018');
export const ROT_H = hex('#e8604a');
export const GOLD = hex('#dda63e');
export const GOLD_D = hex('#74491c');
export const GOLD_H = hex('#ffe49a');
export const STAHL = hex('#aab4c2');
export const STAHL_D = hex('#505a6c');
export const STAHL_H = hex('#f4f8ff');
export const STROH = hex('#d2ac62');
export const STROH_D = hex('#775125');
export const STROH_H = hex('#f6dc9c');
export const ELFENBEIN = hex('#efe2c4');
export const ELFENBEIN_D = hex('#9c8a68');
export const HOHL = hex('#0d080e');
/** Kaltes Licht der Irrlichter und des Totengeists. */
export const GEISTERBLAU = hex('#58b4ff');
export const GEISTERKERN: RGB = [0.86, 0.97, 1];

/** Gewebtes Tuch: weiche Flecken, dazu ein feiner senkrechter Faden. */
export const tuch = (a: RGB, d: RGB, seed: number, o: P2): Farbe => (x, y) => mix3(d, a, klemme(0.22 + fbm((x - o[0]) / 38 + 40, (y - o[1]) / 84 + 40, 3, seed) * 1.15));
/** Lack: tiefer Grund mit breiten, weichen Lichtern. */
export const lack = (a: RGB, d: RGB, seed: number, o: P2): Farbe => (x, y) => mix3(d, a, klemme(0.1 + fbm((x - o[0]) / 46 + 40, (y - o[1]) / 30 + 40, 2, seed) * 1.3));
/** Ferne Glieder liegen eine Stufe dunkler und kühler. */
export const fern = (f: RGB, k: number): RGB => mix3(f, hex('#1a1826'), k > 0.85 ? 0 : 0.34);
