// Gemeinsames der Monarchen vom Nil: breiter Halskragen, Goldreifen, Uräus, Stirnband, Sichelschwert und das Anch auf dem Schild.
import { hex, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { AmArm, Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL } from '../king/measures';
import { schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { flaeche, zug } from './parts';

export const LAPIS = hex('#1f3f9e'), TUERKIS = hex('#22a79c'), KARNEOL = hex('#c2482c'), LEINEN: RGB = [1, 0.96, 0.86], LEINEN_DUNKEL = hex('#b9a98c');

/** Farbringe des Halskragens von innen nach außen. */
const RINGE: [number, RGB][] = [[24, GOLD_HELL], [36, TUERKIS], [48, GOLD], [60, LAPIS], [72, GOLD], [84, KARNEOL], [200, GOLD_HELL]];
const ringfarbe = (m: number): RGB => RINGE.find(([r]) => m < r)![1];
const KRAGEN: Pt[] = [[530, 178], [560, 160], [604, 158], [636, 172], [656, 200], [664, 232], [634, 254], [590, 262], [548, 256], [512, 238], [508, 206]];
/** Der Kragen in Ringen um den Hals; `b` trägt ihn über jeder Abbildung der Schulter. */
function halskragen(b: Figurenblatt, m: Abb, a: number): void {
  flaeche(b.teil('brust'), KRAGEN, m, { f: GOLD, rund: 24, ao: 0.5 * a, a, glanz: 0.7, win: 0.1 });
  for (const r of [30, 42, 54, 66, 78]) {
    const bogen: Gl[] = Array.from({ length: 13 }, (_v, i): Gl => {
      const w = Math.PI * (-0.06 + (i / 12) * 1.12);
      return [588 + Math.cos(w) * r * 0.98, 172 + Math.sin(w) * r, 4.6];
    });
    zug(b, bogen, m, ringfarbe(r), { a, glanz: 0.5 });
  }
  for (let i = 0; i < 9; i++) zug(b, [[520 + i * 17, 246 + 14 * Math.sin((i / 8) * Math.PI), 3.6], [520.6 + i * 17, 252 + 14 * Math.sin((i / 8) * Math.PI), 3.2]], m, TUERKIS, { a, glanz: 0.8 });
}
export const kragen: Pick<Tracht, 'kragen' | 'schulter'> = { kragen: (b, h) => halskragen(b, h.T, 1), schulter: (b, h, a, heb) => halskragen(b, schulterAbb(h, heb), a) };

/** Reifen am Oberarm und breite Schiene am Handgelenk. */
export const reifen = (b: Figurenblatt, m: AmArm, a: number, dick: number): void => {
  const quer = (x: number, y: number, k: number, w: number, f: RGB) => zug(b, [[...m(x, y - 24 * dick, k), w], [...m(x, y, k), w], [...m(x, y + 24 * dick, k), w]], (u, v) => [u, v], f, { a, glanz: 1 });
  quer(672, 334, 1, 7, GOLD);
  quer(684, 334, 1, 4, TUERKIS);
};

/** Aufgerichtete Kobra über der Stirn. */
export function uraeus(b: Figurenblatt, m: Abb, x: number, y: number): void {
  b.zug([[x - 6, y + 14, 5], [x + 6, y + 4, 5.5], [x + 5, y - 12, 7.5], [x + 1, y - 26, 6], [x + 9, y - 32, 4.5], [x + 16, y - 27, 2]], m, GOLD_HELL, { glanz: 1 });
  b.zug([[x + 3, y - 10, 2.6], [x + 2, y - 20, 2.2]], m, KARNEOL);
}

/** Chepesch: gerader Schaft, dann der Bogen der Sichel. */
export const chepesch: NonNullable<Tracht['klinge']> = (b, m, lang, frei, win) => {
  const L = lang * 0.94, bronze = (x: number, y: number): RGB => mix3(hex('#e0a552'), hex('#9a5f28'), 0.5 + 0.5 * Math.sin(x / 17 + y / 23));
  if (lang > 26) {
    b.zug([[14, 0, 9], [L * 0.42, 0, 8]], m, hex('#b77a38'), { glanz: 0.9 });
    if (frei > 0.93) b.flaeche([[L * 0.38, -9], [L * 0.5, -26], [L * 0.7, -38], [L * 0.88, -30], [L, 2, 1], [L * 0.86, -8], [L * 0.7, -12], [L * 0.54, 0], [L * 0.44, 10]], m, { f: bronze, rund: 9, ao: 0.4, aoR: 8, glanz: 1, win }, 6);
    else b.zug([[L * 0.4, 0, 9], [L, 0, 9]], m, hex('#b77a38'), { glanz: 0.9 });
  }
  b.zug([[-28, 0, 7.5], [16, 0, 7.5]], m, LAPIS).zug([[-32, 0, 9.5], [-30, 0, 9.5]], m, GOLD_HELL, { glanz: 1 }).zug([[14, -10, 6], [16, 10, 6]], m, GOLD, { glanz: 1 });
};
/** Anch, von zwei Türkisen gefasst. */
export const anch: NonNullable<Tracht['wappen']> = (b, m) => {
  b.zug([[0, -14, 11], [-24, -44, 11], [-18, -80, 11], [0, -92, 11], [18, -80, 11], [24, -44, 11], [0, -14, 11]], m, GOLD_HELL, { glanz: 1, ao: 0.4, aoR: 6 });
  b.zug([[-46, 0, 11], [46, 0, 11]], m, GOLD_HELL, { glanz: 1 }).zug([[0, -6, 11], [0, 88, 12]], m, GOLD_HELL, { glanz: 1 }).knopf(0, 0, 8, m, KARNEOL).knopf(-58, 50, 8, m, TUERKIS).knopf(58, 50, 8, m, TUERKIS);
};
