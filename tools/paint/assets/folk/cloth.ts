// Stoffe, Farben und Falten. Muster hängen an einem Körperpunkt, damit sie mitwandern statt zu schwimmen.
import { type Blatt, fbm, glied, hex, klemme, mix3, type Gl, type RGB } from '../../core';
import { G, type Abb, type P2 } from './pose';

export const HAUT = hex('#d69c74');
export const HAUT_D = hex('#8f5a42');
export const LEDER = hex('#4a3022');
export const LEDER_H = hex('#7a4f34');
export const HOLZ = hex('#7a5836');
export const HOLZ_D = hex('#3d2a1e');
export const HAAR = hex('#4a3224');
export const STIEFEL = hex('#38261e');
export const EISEN = hex('#8d97a2');
export const EISEN_D = hex('#474e59');
export const GOLD = hex('#d9a441');
export const DUNKEL = hex('#1d1416');

export type Farbe = (x: number, y: number) => RGB;
export type Paar = [RGB, RGB];

/** Fleckiger Stoff aus zwei Tönen, verankert an `o`. */
export const stoff = ([hell, dunkel]: Paar, s: number, seed: number, [ox, oy]: P2 = [0, 0]): Farbe =>
  (x, y) => mix3(hell, dunkel, klemme(fbm((x - ox) / s + 40, (y - oy) / (s * 1.6) + 40, 3, seed) * 1.5 - 0.42));

/** Holz mit Maserung längs der Richtung w (Bogenmaß). */
export const maserung = ([hell, dunkel]: Paar, w: number, [ox, oy]: P2, seed = 3): Farbe => {
  const c = Math.cos(w), s = Math.sin(w);
  return (x, y) => {
    const l = (x - ox) * c + (y - oy) * s, q = -(x - ox) * s + (y - oy) * c;
    return mix3(hell, dunkel, klemme(fbm(q / 7 + 50, l / 70 + 50, 3, seed) * 1.7 - 0.45));
  };
};

/** Kettengeflecht: Ringe in versetzten Reihen, als feines Muster heller und dunkler Punkte. */
export const geflecht = ([hell, dunkel]: Paar, [ox, oy]: P2 = [0, 0]): Farbe => (x, y) => {
  const zeile = Math.floor((y - oy) / 13), u = Math.sin(((x - ox) / 17 + (zeile & 1) * 0.5) * Math.PI * 2), v = Math.sin(((y - oy) / 13) * Math.PI * 2);
  return mix3(dunkel, hell, klemme(0.45 + 0.3 * u + 0.25 * v + (fbm(x / 40, y / 40, 2, 9) - 0.5) * 0.6));
};

/** Falten auf der zuletzt gemalten Form: abwechselnd Grat und Tal. */
export function falten(b: Blatt, zuege: Gl[][], m: Abb, k = 0.8, r = 13): void {
  zuege.forEach((p, i) => b.wulst(glied(G(p, m)), i % 2 ? -k : k, r, i % 2 ? -0.24 : 0.12));
}

/** Riemen, Gürtel, Saum: Strich in Vorbildmaßen. */
export function riemen(b: Blatt, p: Gl[], m: Abb, f: RGB, o: Parameters<Blatt['strich']>[2] = {}): void {
  b.strich(G(p, m), f, { ao: 0.3, aoR: 6, ...o });
}
