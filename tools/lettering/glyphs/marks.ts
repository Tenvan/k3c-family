// Akzente und Umlautpunkte. Lage: x = Mitte des Buchstabens, y = 0 an der Oberkante des Buchstabens (x-Höhe oder Versalhöhe).

import { dot, type Kit } from '../kit';
import type { Ink } from '../nib';

export type Mark = 'dots' | 'acute' | 'grave' | 'hat' | 'tilde' | 'ring' | 'hook';

const ringPath = (y: number, r: number): string =>
  `M ${-r} ${y} C ${-r} ${y - r * 0.56} ${-r * 0.56} ${y - r} 0 ${y - r} C ${r * 0.56} ${y - r} ${r} ${y - r * 0.56} ${r} ${y}`
  + ` C ${r} ${y + r * 0.56} ${r * 0.56} ${y + r} 0 ${y + r} C ${-r * 0.56} ${y + r} ${-r} ${y + r * 0.56} ${-r} ${y}`;

export const MARKS: Record<Mark, (k: Kit) => Ink[]> = {
  dots: (k) => [dot(k, -88, 130, 1.04), dot(k, 88, 130, 1.04)],
  acute: () => [{ d: 'M 60 190 L -50 84', w: [0.95, 0.5], a: 10 }],
  grave: () => [{ d: 'M -64 190 L 50 88', w: [0.9, 0.4] }],
  hat: () => [{ d: 'M -92 88 L 4 178 L 96 88', w: 0.6 }],
  tilde: () => [{ d: 'M -108 104 C -66 176 -24 160 0 136 C 26 108 66 92 108 158', w: 0.6 }],
  ring: () => [{ d: ringPath(134, 54), w: 0.46 }],
  hook: () => [{ d: 'M 6 6 L -4 -46 C 50 -56 76 -84 62 -118 C 50 -148 0 -156 -56 -136', w: 0.52 }],
};

/** Zusammengesetzte Zeichen: Grundbuchstabe und Akzent. */
export const ACCENTED: Record<string, readonly [string, Mark]> = {
  Ä: ['A', 'dots'], Ö: ['O', 'dots'], Ü: ['U', 'dots'], ä: ['a', 'dots'], ö: ['o', 'dots'], ü: ['u', 'dots'],
  À: ['A', 'grave'], Á: ['A', 'acute'], Â: ['A', 'hat'], Ã: ['A', 'tilde'], Å: ['A', 'ring'], Ç: ['C', 'hook'],
  È: ['E', 'grave'], É: ['E', 'acute'], Ê: ['E', 'hat'], Ë: ['E', 'dots'],
  Ì: ['I', 'grave'], Í: ['I', 'acute'], Î: ['I', 'hat'], Ï: ['I', 'dots'],
  Ñ: ['N', 'tilde'], Ò: ['O', 'grave'], Ó: ['O', 'acute'], Ô: ['O', 'hat'], Õ: ['O', 'tilde'],
  Ù: ['U', 'grave'], Ú: ['U', 'acute'], Û: ['U', 'hat'], Ý: ['Y', 'acute'],
  à: ['a', 'grave'], á: ['a', 'acute'], â: ['a', 'hat'], ã: ['a', 'tilde'], å: ['a', 'ring'], ç: ['c', 'hook'],
  è: ['e', 'grave'], é: ['e', 'acute'], ê: ['e', 'hat'], ë: ['e', 'dots'],
  ì: ['ı', 'grave'], í: ['ı', 'acute'], î: ['ı', 'hat'], ï: ['ı', 'dots'],
  ñ: ['n', 'tilde'], ò: ['o', 'grave'], ó: ['o', 'acute'], ô: ['o', 'hat'], õ: ['o', 'tilde'],
  ù: ['u', 'grave'], ú: ['u', 'acute'], û: ['u', 'hat'], ý: ['y', 'acute'], ÿ: ['y', 'dots'],
};
