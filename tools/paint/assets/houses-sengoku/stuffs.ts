// Baustoffe der Welt Sengoku je Ausbaustufe: 1 Bambus, Lehm und Stroh, 2 Holz, Putz und graue Ziegel, 3 Zinnober und Kupfer, 4 schwarzer Lack mit Gold, 5 weißer Putz, blaue Ziegel, Gold und Kristall.
import { hex } from '../../core';
import { GOLD, HOLZ, KUPFER, STROH, type Stoff, type Ton } from '../shared/build/materials';

export type Nr = 1 | 2 | 3 | 4 | 5;
export const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });

export const BAMBUS = ton('#8f9a4c', '#4c5a2a', '#c8cc80'), BAMBUS_ALT = ton('#b39a5e', '#6c5834', '#dcc890');
export const ZEDER = ton('#6e4a34', '#372420', '#9c7250'), LACK = ton('#2c2628', '#121014', '#5e5458'), ZINNOBER = ton('#a8432c', '#5c1f18', '#d8714a');
export const INDIGO = ton('#2c4a7c', '#16274a', '#5a7cb0'), PAPIER = ton('#e8dcc0', '#a8977a', '#fff6e0'), MATTE = ton('#b8a468', '#74643c', '#dccc94');
export const FELS = ton('#7e7c78', '#44444a', '#aeaaa0'), KIEFERNGRUEN = ton('#2f5a3a', '#14301f', '#6c9a54'), BLUETE = ton('#e08aa0', '#a04c6c', '#ffd4d8');

/** Tragendes Holz, Wandfach und Stein des Sockels gehören zur Stufe. */
export interface Art { stoff: Stoff; holz: Ton; fach: Ton; stein: Ton }
const grund = { mauer: FELS, moosig: 0.4 };
export const ART: Record<Nr, Art> = {
  1: { stoff: { nr: 1, ...grund, dach: STROH, deckung: 'stroh', zier: BAMBUS_ALT, zierGlanz: 0 }, holz: ZEDER, fach: ton('#a88a5e', '#665038', '#ccb084'), stein: FELS },
  2: { stoff: { nr: 2, ...grund, dach: ton('#5d625f', '#343836', '#8d938c'), deckung: 'schiefer', zier: HOLZ, zierGlanz: 0 }, holz: ZEDER, fach: ton('#cbbb98', '#8c7c60', '#e6dabc'), stein: FELS },
  3: { stoff: { nr: 3, ...grund, dach: KUPFER, deckung: 'blech', zier: KUPFER, zierGlanz: 0.5 }, holz: ZINNOBER, fach: ton('#d3c3a0', '#968463', '#ece1c4'), stein: ton('#87827a', '#4a4748', '#b6b0a2') },
  4: { stoff: { nr: 4, ...grund, dach: ton('#3c4350', '#20252e', '#6c7685'), deckung: 'schiefer', zier: GOLD, zierGlanz: 0.6 }, holz: LACK, fach: ton('#c4bca9', '#837b6c', '#e2dccb'), stein: ton('#6c7078', '#383c46', '#9ca0a6') },
  5: { stoff: { nr: 5, ...grund, moosig: 0.15, dach: ton('#2f5a96', '#1a3260', '#5f8fc8'), deckung: 'schiefer', zier: GOLD, zierGlanz: 0.7 }, holz: ton('#8c2f28', '#451517', '#c25a44'), fach: ton('#e6e2d6', '#a09c94', '#fcfaf0'), stein: ton('#a6a49e', '#62626a', '#d2d0c6') },
};
/** Anteil der Ausbaustufe: 0 auf Stufe 1, 1 auf Stufe 5. */
export const anteil = (nr: Nr): number => (nr - 1) / 4;
