// Farben der Schattenbrut und fleckige Stoffe, deren Muster an einem Körperpunkt hängt.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import type { P2 } from './rig';

export const MAGENTA = hex('#e24fbd');
export const VIOLETT = hex('#7a2fc0');
export const WEISSGLUT: RGB = [1, 0.82, 0.96];
export const KNOCHEN = hex('#e2d3b8');
export const KNOCHEN_D = hex('#7c6a62');
export const HAUT = hex('#5e525c');
export const HAUT_D = hex('#2a232d');
export const ZOTTEL = hex('#4b4052');
export const ZOTTEL_D = hex('#1a1520');
export const KRALLE = hex('#9a8c86');
export const FELL = hex('#6a4a36');
export const FELL_D = hex('#2c1f1e');
export const HOLZ = hex('#6b4f38');
export const HOLZ_D = hex('#2f241f');
export const EISEN = hex('#6f757f');
export const LEDER = hex('#4a2f22');
export const LEDER_D = hex('#231713');

/** Wolfsfell: Umhang und Kapuze. */
export const PELZ = hex('#6f645f');
export const PELZ_H = hex('#c0b4a2');
export const PELZ_D = hex('#241f23');
/** Zufälliger Ton eines Büschels; `hell` = Anteil heller Haare. */
export const pelzton = (r: () => number, hell: number): RGB => (r() < hell ? mix3(PELZ, PELZ_H, r() * 0.9) : mix3(PELZ_D, PELZ, r() * 0.8));

export type Farbe = (x: number, y: number) => RGB;
/** Fleckiger Stoff aus zwei Tönen. */
export const stoff = (a: RGB, d: RGB, s: number, seed: number, o: P2 = [0, 0]): Farbe => (x, y) => mix3(a, d, klemme(fbm((x - o[0]) / s + 40, (y - o[1]) / (s * 1.5) + 40, 3, seed) * 1.6 - 0.45));
/** Verwitterter Knochen. */
export const knochen = (o: P2, s = 26, hell: RGB = KNOCHEN): Farbe => (x, y) => mix3(hell, KNOCHEN_D, klemme(fbm((x - o[0]) / s + 30, (y - o[1]) / (s * 1.4) + 30, 3, 6) * 1.7 - 0.52));
