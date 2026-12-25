// Baustoffe der Welt Britannien je Ausbaustufe: 1 Lehm, Eiche und Stroh, 2 Feldstein mit Fachwerk und Schindeln, 3 Sandstein, Ziegel und Kupfer,
// 4 dunkler Granit, Schiefer und Eisen, 5 heller Kalkstein, blauer Schiefer, Gold und Kristall.
import { hex } from '../../core';
import { EISEN, GOLD, KUPFER, STROH, type Stoff, type Ton } from '../shared/build/materials';

export type Nr = 1 | 2 | 3 | 4 | 5;
export const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });

export const EICHE = ton('#4e3a2c', '#241a16', '#7a5c42'), EICHE_ALT = ton('#6b5946', '#3a2f28', '#968066');
export const LEHM = ton('#b39a72', '#7a6448', '#d3bd94'), KALK = ton('#e6dcc2', '#a89c82', '#fcf4dc');
export const FELDSTEIN = ton('#84806f', '#4c4b45', '#aea88f'), KREIDE = ton('#c9c4b2', '#8a867a', '#ece8d8');
/** Blau aus Färberwaid für Spiralen und Schilde. */
export const WAID = hex('#3f6f9c');
export const LAUB = ton('#4c6c34', '#243a22', '#8ca04c'), HEIDE = ton('#9a5c9c', '#5c3464', '#d8a0d0');

/** Fachwerk der Stufe: Holz und Gefach. */
export interface Art { stoff: Stoff; holz: Ton; fach: Ton }
export const ART: Record<Nr, Art> = {
  1: { stoff: { nr: 1, mauer: FELDSTEIN, dach: STROH, deckung: 'stroh', zier: EICHE_ALT, zierGlanz: 0, moosig: 0.7 }, holz: EICHE_ALT, fach: LEHM },
  2: { stoff: { nr: 2, mauer: FELDSTEIN, dach: ton('#6e6252', '#38302a', '#9c8c74'), deckung: 'schindel', zier: EISEN, zierGlanz: 0.3, moosig: 0.6 }, holz: EICHE, fach: ton('#d6c69c', '#988864', '#efe2ba') },
  3: { stoff: { nr: 3, mauer: ton('#a08a66', '#66563f', '#cbb58a'), dach: ton('#94503a', '#4f2a22', '#c07a56'), deckung: 'schindel', zier: KUPFER, zierGlanz: 0.5, moosig: 0.35 }, holz: EICHE, fach: KALK },
  4: { stoff: { nr: 4, mauer: ton('#666c6e', '#3b4043', '#949a96'), dach: ton('#434b56', '#262b33', '#717c86'), deckung: 'schiefer', zier: ton('#69737f', '#2e343d', '#b6c2ce'), zierGlanz: 0.7, moosig: 0.3 }, holz: ton('#33282a', '#171214', '#5e4c48'), fach: KALK },
  5: { stoff: { nr: 5, mauer: ton('#dad4c2', '#98948a', '#faf6ea'), dach: ton('#2d5688', '#182f54', '#5f90c4'), deckung: 'schiefer', zier: GOLD, zierGlanz: 0.65, moosig: 0.1 }, holz: ton('#4c3428', '#22170f', '#7c5a40'), fach: ton('#eae6d8', '#a8a294', '#fdfbf0') },
};
/** Anteil der Ausbaustufe: 0 auf Stufe 1, 1 auf Stufe 5. */
export const anteil = (nr: Nr): number => (nr - 1) / 4;
