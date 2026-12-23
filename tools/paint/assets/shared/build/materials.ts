// Farben und Oberflächen aller Bauten. Jede Ausbaustufe ist ein Satz `Stoff` (Mauer, Dach, Zier); wer ein Haus malt, nimmt `STUFEN[1..5]`
// und reicht den Satz an die Bausteine weiter, dann passen Häuser, Burg, Mauer und Turm von selbst zusammen.
import { fbm, glatt, hex, klemme, mix3, type RGB } from '../../../core';

/** Drei Töne eines Stoffs: Grundton, Schatten, Licht. */
export interface Ton { g: RGB; d: RGB; h: RGB }

const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });

export const HOLZ = ton('#74533a', '#3e2b20', '#a47c52');
/** Frisch geschnittenes Holz: Gerüste, Spitzen der Pfähle. */
export const HOLZ_FRISCH = ton('#a57a4c', '#6b4a2e', '#cfa36c');
export const STROH = ton('#b08a4c', '#5a4228', '#dcb872');
export const STEIN = ton('#8a8478', '#57544f', '#aca28e');
export const KUPFER = ton('#a5623a', '#5c3322', '#dc9360');
export const EISEN = ton('#4c525c', '#262a31', '#87909c');
export const GOLD = ton('#d0923e', '#7a4c1e', '#f8cb80');
export const LEINEN = ton('#c2ab84', '#8a7355', '#dcc9a2');
/** Blau des Königshauses, wie der Mantel des Königs. */
export const BLAU = ton('#33508a', '#1b2c56', '#5f83c0');
export const KRISTALL = ton('#5fd0e0', '#1f6f9c', '#d8fbff');

export const MOOS: RGB = hex('#5c6a34');
export const GRUENSPAN: RGB = hex('#5a9482');
export const SEIL: RGB = hex('#b7a07a');
export const SEIL_D: RGB = hex('#6d5a40');
/** Tiefe Öffnungen: Türen, Scharten, Hohlräume. */
export const DUNKEL: RGB = hex('#14100f');
/** Licht hinter Fenstern, fürs Glutbild. */
export const FENSTERLICHT: RGB = [1, 0.72, 0.3];
/** Licht der Kristalle, fürs Glutbild. */
export const KRISTALLLICHT: RGB = [0.36, 0.86, 1];

/** Deckung der Dächer: Stroh in Bündeln, Holzschindeln, Blechbahnen mit Falz, Schieferplatten. */
export type Deckung = 'stroh' | 'schindel' | 'blech' | 'schiefer';

/** Ein Satz Baustoffe. `zier` = Bänder, Beschläge, Spitzen; `moosig` = Anteil Moos an Fuß und Fugen. */
export interface Stoff {
  nr: 1 | 2 | 3 | 4 | 5;
  mauer: Ton;
  dach: Ton;
  deckung: Deckung;
  zier: Ton;
  zierGlanz: number;
  moosig: number;
}

/** Baustoffe je Ausbaustufe: 1 Holz, 2 Stein, 3 Kupfer, 4 Eisen, 5 Kristall. */
export const STUFEN: Record<1 | 2 | 3 | 4 | 5, Stoff> = {
  1: { nr: 1, mauer: HOLZ, dach: STROH, deckung: 'stroh', zier: ton('#5a4632', '#33261c', '#8a6c4a'), zierGlanz: 0, moosig: 0.55 },
  2: { nr: 2, mauer: STEIN, dach: ton('#7d6a55', '#43372d', '#a8937a'), deckung: 'schindel', zier: EISEN, zierGlanz: 0.3, moosig: 0.5 },
  3: { nr: 3, mauer: ton('#94897a', '#5f574e', '#b9ac95'), dach: KUPFER, deckung: 'blech', zier: KUPFER, zierGlanz: 0.5, moosig: 0.35 },
  4: { nr: 4, mauer: ton('#6d7078', '#43464e', '#979aa0'), dach: ton('#4a5260', '#2b313b', '#78828f'), deckung: 'schiefer', zier: ton('#69737f', '#2e343d', '#b6c2ce'), zierGlanz: 0.7, moosig: 0.18 },
  5: { nr: 5, mauer: ton('#a9b0ba', '#6d7686', '#d6dbe0'), dach: ton('#2c4f78', '#182c4a', '#5d8fb8'), deckung: 'schiefer', zier: GOLD, zierGlanz: 0.6, moosig: 0.08 },
};

/** Farbe zwischen Schatten (v = -1), Grundton (0) und Licht (1). */
export const stimme = (t: Ton, v: number): RGB => mix3(t.g, v > 0 ? t.h : t.d, klemme(Math.abs(v)));

/** Maserung senkrechter Hölzer; `s` macht jedes Holz eigen. */
export function maserung(s: number, t: Ton = HOLZ): (x: number, y: number) => RGB {
  return (x, y) => stimme(t, ((fbm(x / 2.6 + s, y / 34, 3, s) - 0.5) + (fbm(x / 14, y / 40, 2, s + 4) - 0.5) * 0.6) * 2.1);
}

/** Maserung liegender Hölzer. */
export function quer(s: number, t: Ton = HOLZ): (x: number, y: number) => RGB {
  const f = maserung(s, t);
  return (x, y) => f(y, x);
}

/** Verwittert ein Holz am Fuß: Moos und Nässe von `y0` (hoch) bis `y1` (Boden). */
export function bemoost(f: (x: number, y: number) => RGB, s: number, y0: number, y1: number, k = 0.5): (x: number, y: number) => RGB {
  return (x, y) => mix3(f(x, y), MOOS, k * glatt(0.5, 0.7, fbm(x / 7, y / 12, 2, s) + glatt(y0, y1, y) * 0.16));
}
