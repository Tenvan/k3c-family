// Gemeinsames der Monarchen von Britannien: Kettengeflecht, Karotuch, der rote Drache und ein helles Schwert.
import { hex, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';

export const STAHL = hex('#aeb6c4'), STAHL_DUNKEL = hex('#4c5462'), SMARAGD = hex('#2fae6a');

/** Kettengeflecht: versetzte helle und dunkle Ringe. */
export const kette = (x: number, y: number): RGB => {
  const zeile = Math.floor(y / 7), k = Math.sin((x + (zeile % 2) * 4.5) * 0.7) * Math.sin(y * 0.9);
  return mix3(STAHL, STAHL_DUNKEL, 0.42 + 0.4 * k);
};
/** Karo in den Farben der Highlands; `f` = Grundton. */
export const karo = (f: RGB, linie: RGB, hell: RGB) => (x: number, y: number): RGB => {
  const s = (v: number, w: number, d: number) => (((v % w) + w) % w < d ? 1 : 0), quer = s(x + y * 0.2, 34, 12) + s(y - x * 0.2, 34, 12);
  return s(x + y * 0.2 + 20, 34, 3) + s(y - x * 0.2 + 20, 34, 3) > 0 ? hell : mix3(f, linie, quer * 0.42);
};

/** Schreitender Drache mit erhobener Schwinge, etwa 200 breit und 150 hoch um 0, 0. */
export function drache(b: Figurenblatt, m: Abb, f: RGB): void {
  const o = { f, rund: 8, ao: 0.15, aoR: 4, glanz: 0.6 } as const, zug = (p: Gl[]) => b.zug(p, m, f, { glanz: 0.6 });
  // Leib vom Hals bis zum geringelten Schwanz
  zug([[74, -44, 7], [58, -34, 10], [46, -8, 13], [14, 12, 17], [-24, 12, 15], [-54, 0, 10], [-78, -22, 7], [-74, -52, 5], [-52, -56, 4], [-50, -42, 3]]);
  b.flaeche([[62, -52], [78, -62], [104, -50, 1], [86, -44], [100, -36, 1], [74, -34]], m, o, 5).zug([[70, -56, 3], [58, -72, 1.5]], m, f);
  // Schwinge mit drei Spannen
  b.flaeche([[22, 2], [30, -40], [18, -84, 1], [-2, -60], [-20, -78, 1], [-28, -48], [-52, -54, 1], [-34, -18], [-10, 4]], m, o, 5);
  for (const [x, y] of [[18, -82], [-20, -76], [-50, -52]]) b.zug([[14, -2, 2.6], [x, y, 1.6]], m, mix3(f, STAHL_DUNKEL, 0.6));
  zug([[40, 4, 8], [66, 18, 6], [88, 8, 4]]);
  zug([[26, 20, 8], [38, 48, 6], [54, 56, 4]]);
  zug([[-26, 18, 10], [-14, 44, 6], [-24, 62, 5], [-6, 66, 4]]);
  zug([[-42, 10, 9], [-54, 40, 6], [-68, 58, 5], [-50, 64, 4]]);
}
export const drachenschild: NonNullable<Tracht['wappen']> = (b, m) => drache(b, (x, y) => m(x * 0.78, y * 1.05 - 8), GOLD_HELL);

/** Breite helle Klinge mit Hohlkehle, gerade Parierstange, Edelstein im Knauf. */
export const lichtschwert = (stein: RGB): NonNullable<Tracht['klinge']> => (b, m, lang, frei, win) => {
  if (lang > 26) {
    const L = lang, spitze: Pt[] = frei > 0.93 ? [[L - 26, -9], [L, 0, 1], [L - 26, 9]] : [[L, -9, 1], [L, 9, 1]];
    b.flaeche([[14, -11, 1], [L * 0.5, -10], ...spitze, [L * 0.5, 10], [14, 11, 1]], m, { f: [0.92, 0.97, 1.08], rund: 8, ao: 0.4, aoR: 8, glanz: 1, win }, 6);
    b.zug([[20, 0, 2.6], [L * 0.75, 0, 1.6]], m, hex('#6f8fc0'));
  }
  b.zug([[-28, 0, 7], [14, 0, 7]], m, hex('#5a2c1c')).zug([[12, -30, 5], [15, 0, 7], [12, 30, 5]], m, GOLD, { glanz: 1 }).knopf(-33, 0, 9.5, m, GOLD_HELL).knopf(-33, 0, 5, m, stein);
};

/** Knotenband aus zwei verschlungenen Linien entlang einer Bahn. */
export function knotenband(b: Figurenblatt, m: Abb, bahn: [number, number][], hub: number, f: RGB, n = 34): void {
  const auf = (t: number): [number, number] => {
    const s = t * (bahn.length - 1), i = Math.min(bahn.length - 2, Math.floor(s)), k = s - i;
    return [mix(bahn[i]![0], bahn[i + 1]![0], k), mix(bahn[i]![1], bahn[i + 1]![1], k)];
  };
  for (const seite of [1, -1]) b.zug(Array.from({ length: n }, (_v, i): Gl => {
    const [x, y] = auf(i / (n - 1));
    return [x, y + seite * hub * Math.sin(i * 1.15), 2.6];
  }), m, f, { glanz: 0.5 });
}
