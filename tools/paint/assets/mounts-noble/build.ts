// Körperbau der edlen Pferde: Umrisse, Fell und Hufe je Tier. Gerechnet wird in den Maßen des Standardpferds, darum passen dessen Haltung und Gänge.
import { fbm, glatt, hex, mix3, type Pt, type RGB } from '../../core';
import { um, type Abb, type P2 } from '../king/chain';
import type { Haltung } from '../king/pose';

/** Fell an einer Stelle der Ruhelage. */
export type Fell = (x: number, y: number) => RGB;
export interface Bau {
  rumpf: Pt[]; kopf: Pt[];
  fell: Fell;
  /** Maul und Nüstern, Ohr innen, Auge. */
  maul: RGB; ohr: RGB; auge: RGB;
  /** Breite der Beine gegen das Standardpferd. */
  bein: number;
  huf: RGB; geteilt?: boolean;
  /** Haar über der Fessel; 0 = glatt. */
  behang: number; haar: [RGB, RGB];
  /** Drehung des Kopfs am Genick, + = Nase zur Brust. */
  nick: number;
}

export const KUEHL = hex('#4a5470');
/** Abgewandte Seite: kühler und dunkler. */
export const fern = (f: Fell): Fell => (x, y) => {
  const [r, g, b] = f(x, y);
  return mix3([r * 0.78, g * 0.78, b * 0.82], KUEHL, 0.2);
};
/** Weißes Fell ist nie ganz weiß, damit es im vollen Licht noch Zeichnung behält. */
const GEDAEMPFT = 0.8;
/** Fell mit weichen Wolken zwischen Licht und Schatten; zum Bauch hin kühler. */
export function wolkig([hell, mitte, tief]: [RGB, RGB, RGB], seed: number): Fell {
  return (x, y) => {
    const n = fbm(x / 70 + seed, y / 58 + seed, 3, seed) - 0.5, c = mix3(mitte, n > 0 ? hell : tief, Math.abs(n) * 1.2);
    const [r, g, b] = mix3(c, tief, 0.4 * glatt(600, 720, y) * glatt(1010, 790, y));
    return [r * GEDAEMPFT, g * GEDAEMPFT, b * GEDAEMPFT];
  };
}

const GENICK: P2 = [915, 240];
/** Kopf samt Zaum: Haltung des Standardpferds, dazu die eigene Neigung am Genick. */
export const kopfAbb = (h: Haltung, nick: number): Abb => (x, y) => h.K(...um(x, y, GENICK, GENICK, nick));
export const kopfRueck = (h: Haltung, nick: number): Abb => (X, Y) => um(...h.rK(X, Y), GENICK, GENICK, -nick);

type Kasten = [x0: number, y0: number, x1: number, y1: number];
/** Legt das Strichfeld eines Körperteils (Kasten aus king/strokes) auf einen anderen Kasten. */
export const feld = (m: Abb, [a, b, c, d]: Kasten, [e, f, g, h]: Kasten): Abb => (x, y) => m(e + ((x - a) / (c - a)) * (g - e), f + ((y - b) / (d - b)) * (h - f));
/** Kästen des Strichfelds: Schweif, Mähne, Sattel, Gerät. */
export const KASTEN = {
  schweif: [40, 430, 290, 900], maehne: [600, 110, 985, 500], sattel: [450, 340, 725, 460], geraet: [-125, -150, 285, 170], pferdekopf: [880, 130, 1085, 445],
} satisfies Record<string, Kasten>;
