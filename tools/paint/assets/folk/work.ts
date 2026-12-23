// Arbeitsbewegungen: Hacken mit der Axt (beidhändig, Schlag nach vorn unten) und Hämmern auf einen Pflock. Beide laufen als Schleife um.
import { glatt, klemme } from '../../core';
import { stuetzen, type Stuetze } from './keys';
import { mitHand, STAND, type Haltung, type P2 } from './pose';

const stand = (o: Partial<Haltung>): Haltung => ({ ...STAND, nx: -128, fx: 118, hy: 22, ende: 118, lang: 236, tief: 0, ...o } as Haltung);

/** Zeitpunkt des Aufschlags im Hacken und im Hämmern (Anteil des Umlaufs). */
export const TREFFER_HACKEN = 0.6;
export const TREFFER_HAEMMERN = 0.5;

const BEREIT = mitHand(stand({ neig: 9, rund: 6, kopf: 8, becken: 3, wz: 152 }), [96, -506]);
const HACKEN: Stuetze[] = [
  [0, BEREIT],
  [0.14, mitHand(stand({ hx: -14, hy: 34, neig: 4, rund: 4, kopf: 6, dreh: -10, wz: 176 }), [66, -590])],
  [0.34, mitHand(stand({ hx: -36, hy: 8, neig: -9, rund: -7, kopf: -4, becken: -4, dehn: 1.03, dreh: -24, heb: 14, wz: 262, fy: -58, fd: -8, schw: 5, ende: 96 }), [-16, -806])],
  [0.43, mitHand(stand({ hx: -40, hy: 6, neig: -12, rund: -8, kopf: -5, becken: -5, dehn: 1.035, dreh: -28, heb: 16, wz: 272, fy: -62, fd: -10, schw: 3, ende: 92 }), [-26, -800]), 'aus'],
  [0.51, mitHand(stand({ hx: 12, hy: 14, neig: 16, rund: 8, kopf: 6, dreh: 6, heb: 8, wz: 176, nd: 10, ny: -56, schw: -8 }), [120, -690]), 'wucht'],
  [TREFFER_HACKEN, mitHand(stand({ hx: 42, hy: 62, neig: 42, rund: 20, kopf: 28, becken: 12, dehn: 0.97, dreh: 22, wz: 72, nd: 26, ny: -74, nx: -118, schw: -12 }), [232, -330]), 'gerade'],
  [0.665, mitHand(stand({ hx: 44, hy: 72, neig: 45, rund: 21, kopf: 30, becken: 13, dehn: 0.965, dreh: 23, wz: 67, nd: 28, ny: -76, nx: -116, schw: 7 }), [232, -314]), 'aus'],
  [0.76, mitHand(stand({ hx: 36, hy: 60, neig: 38, rund: 17, kopf: 24, becken: 10, dreh: 16, wz: 76, nd: 20, ny: -66, nx: -120, schw: 2 }), [212, -344])],
  [1, BEREIT],
];

export function hacken(t: number): Haltung {
  const h = stuetzen(HACKEN, t), zitter = Math.sin(t * 150) * glatt(TREFFER_HACKEN, TREFFER_HACKEN + 0.01, t) * klemme(1 - (t - TREFFER_HACKEN) / 0.09);
  return { ...h, wz: h.wz + zitter * 3 };
}

/** Pflock: Lage und Höhe in Einheiten. */
export const PFLOCK: P2 = [272, 330];
const beugt = (o: Partial<Haltung>): Haltung => stand({ nx: -120, fx: 132, hx: 8, hy: 62, neig: 24, rund: 12, kopf: 20, becken: 8, ...o });
const OBEN = mitHand(beugt({ hx: -4, hy: 46, neig: 13, rund: 5, kopf: 15, dreh: -22, heb: 8, wz: 206 }), [-6, -688]);
const AUF: P2 = [82, -PFLOCK[1] - 58];
const HAEMMERN: Stuetze[] = [
  [0, mitHand(beugt({ hy: 60, neig: 21, rund: 10, wz: 128, dreh: 2 }), [62, -470])],
  [0.27, OBEN],
  [0.36, { ...OBEN, wz: 214, hx: -7 }, 'aus'],
  [TREFFER_HAEMMERN, mitHand(beugt({ hx: 14, hy: 72, neig: 30, rund: 15, kopf: 24, dreh: 18, wz: 92, schw: -7, tief: 7 }), AUF), 'wucht'],
  [0.58, mitHand(beugt({ hx: 14, hy: 75, neig: 31, rund: 15, kopf: 25, dreh: 18, wz: 96, schw: 5, tief: 7 }), [AUF[0] - 2, AUF[1] - 16]), 'aus'],
  [1, mitHand(beugt({ hy: 60, neig: 21, rund: 10, wz: 128, dreh: 2 }), [62, -470])],
];

export const haemmern = (t: number): Haltung => stuetzen(HAEMMERN, t);
