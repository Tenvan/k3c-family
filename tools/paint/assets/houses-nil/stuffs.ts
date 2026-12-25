// Baustoffe der Welt Nil je Ausbaustufe: 1 Lehm und Palmholz, 2 Lehmziegel, 3 Sandstein mit Kupfer, 4 Rosengranit mit Eisen, 5 weißer Kalkstein mit Gold und Kristall.
import { hex, type RGB } from '../../core';
import { EISEN, GOLD, KUPFER, type Stoff, type Ton } from '../shared/build/materials';

export type Nr = 1 | 2 | 3 | 4 | 5;
export const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });

export const PALMHOLZ = ton('#7d5c3c', '#453020', '#ab8657');
export const PALMBLATT = ton('#94894a', '#4f4a2a', '#c8bb74');
export const SCHILFROHR = ton('#b89c5e', '#6c5834', '#dcc488');
export const LEHM = ton('#a97f55', '#644730', '#cfa878');
export const SAND = ton('#d0a868', '#94703f', '#ecca90');
/** Farben der Malerei auf Gesims und Säulen. */
export const LAPIS = ton('#2f5a96', '#1a3260', '#5f8fc8');
export const OCKERROT = ton('#a8432c', '#5e221a', '#cf6b48');
export const TUERKIS = ton('#3a9488', '#1e5450', '#74c4b2');
export const OCKER = ton('#d6a445', '#8a6224', '#f2cf80');
export const NILBLAU: RGB[] = [LAPIS.g, OCKER.g, OCKERROT.g, OCKER.g, TUERKIS.g, OCKER.g];

export const STUFEN_NIL: Record<Nr, Stoff> = {
  1: { nr: 1, mauer: LEHM, dach: PALMBLATT, deckung: 'stroh', zier: PALMHOLZ, zierGlanz: 0, moosig: 0 },
  2: { nr: 2, mauer: ton('#bd9364', '#775536', '#dcb688'), dach: SCHILFROHR, deckung: 'stroh', zier: ton('#8a4f34', '#4c2a1e', '#b8774f'), zierGlanz: 0, moosig: 0 },
  3: { nr: 3, mauer: ton('#cda468', '#89673c', '#ebca92'), dach: KUPFER, deckung: 'blech', zier: KUPFER, zierGlanz: 0.5, moosig: 0 },
  4: { nr: 4, mauer: ton('#a8705c', '#613a32', '#d29d84'), dach: ton('#5a4c50', '#30282c', '#86767a'), deckung: 'schiefer', zier: EISEN, zierGlanz: 0.7, moosig: 0 },
  5: { nr: 5, mauer: ton('#dccfb2', '#9b8a6c', '#f8f0dc'), dach: LAPIS, deckung: 'schiefer', zier: GOLD, zierGlanz: 0.7, moosig: 0 },
};
