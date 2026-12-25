// Werkzeug der Bergleute: Hacken, Schaufeln, Fäustel und umgestürzte Loren, aus denen der Gruben-Fürst seinen Thron häufte.
import { fbm, glied, hash2, hex, klemme, kurve, mix3, reihe, type Gl, type Pt } from '../../core';
import { EISEN, HOLZ } from '../mine/common';
import { balken } from '../mine/timber';
import type { Bau } from '../shared/build/sheet';

/** Fuß des Stiels, Winkel (0 = nach oben, positiv nach rechts), Länge des Stiels, Größe des Blatts. */
export interface Werkzeug { x: number; y: number; w: number; l: number; s?: number; seed: number; lk?: number }
const setze = (q: Werkzeug) => { const c = Math.cos(q.w), n = Math.sin(q.w); return (u: number, v: number): [number, number] => [q.x + u * c - v * n, q.y + u * n + v * c]; };
const ROST = hex('#7a4527');
/** Geschmiedetes Eisen mit Rostflecken. */
export const rost = (seed: number) => (X: number, Y: number) => {
  const fleck = fbm(X / 13, Y / 13, 3, seed), c = reihe(EISEN, 0.5 + 0.34 * (fbm(X / 3, Y / 3, 3, seed + 1) - 0.5) + 0.2 * (fleck - 0.5)), k = 0.55 * klemme((fleck - 0.54) * 5);
  return mix3(c, ROST, k);
};

export function hacke(b: Bau, q: Werkzeug): void {
  const P = setze(q), s = q.s ?? 1, H = -q.l, lk = q.lk ?? 1, gl = (p: number[][]): Gl[] => p.map(([u, v, r]) => [...P(u * s, H + v * s), r * s]);
  balken(b, P(0, 0), P(0, H - 9 * s), 4.4 * s, { seed: q.seed, rund: 0.8, lk });
  const bieg = 0.8 + 0.4 * hash2(q.seed, 2);
  b.form(glied(gl([[-62, 26 * bieg, 0.7], [-42, 9 * bieg, 4.4], [-18, 0, 6.6], [0, -2, 7.6], [18, 0, 6.6], [42, 9 * bieg, 4.6], [60, 24 * bieg, 1.2]])), { f: rost(q.seed), rund: 5 * s, ao: 0.7, aoR: 8, glanz: 0.75, lk });
  b.wulst(glied(gl([[-50, 14 * bieg, 0.6], [0, -5, 1.6], [50, 14 * bieg, 0.6]])), 1, 2.4 * s, 0.16);
  const auge: Pt[] = [[-9, -10, 1], [9, -10, 1], [8, 8, 1], [-8, 8, 1]];
  b.form(kurve(auge.map(([u, v, e]): Pt => [...P(u * s, H + v * s), e])), { f: rost(q.seed + 3), rund: 4 * s, ao: 0.5, aoR: 4, glanz: 0.8, lk });
}

export function schaufel(b: Bau, q: Werkzeug): void {
  const P = setze(q), s = q.s ?? 1, H = -q.l, lk = q.lk ?? 1;
  balken(b, P(0, 0), P(0, H), 3.8 * s, { seed: q.seed, rund: 0.85, lk });
  const blatt: Pt[] = [[-17, 2, 1], [17, 2, 1], [19, -24], [11, -44], [0, -52, 1], [-11, -44], [-19, -24]];
  b.form(kurve(blatt.map(([u, v, e]): Pt => [...P(u * s, H + v * s), e])), { f: rost(q.seed + 5), rund: 5 * s, ao: 0.6, aoR: 7, glanz: 0.75, lk });
  b.wulst(glied([[...P(0, H), 3 * s], [...P(0, H - 26 * s), 2.4 * s], [...P(0, H - 40 * s), 0.6]]), 1, 3 * s, 0.1);
}

/** Fäustel mit eckigem Kopf. */
export function faeustel(b: Bau, q: Werkzeug): void {
  const P = setze(q), s = q.s ?? 1, H = -q.l;
  balken(b, P(0, 0), P(0, H), 4 * s, { seed: q.seed, rund: 0.8 });
  b.form([[-21, 9], [21, 9], [23, 5], [23, -9], [20, -13], [-20, -13], [-23, -9], [-23, 5]].map(([u, v]) => P(u * s, H + v * s)), { f: rost(q.seed), rund: 4 * s, ao: 0.6, aoR: 6, glanz: 0.7 });
}

/** Abgerissenes Stück Gleis: zwei Schienen auf Schwellen, vom Punkt in Richtung `w` (0 = nach rechts), am Ende hochgebogen. */
export function gleis(b: Bau, x: number, y: number, w: number, l: number, bug: number, seed: number): void {
  const c = Math.cos(w), n = Math.sin(w), P = (t: number, v: number): [number, number] => { const a = l * t, h = bug * t * t * t; return [x + c * a - n * (v - h), y + n * a + c * (v - h)]; };
  const zahl = Math.round(l / 24);
  for (let i = 0; i < zahl; i++) { const t = (i + 0.4) / zahl, d = (hash2(i, seed) - 0.5) * 0.02; balken(b, P(t + d, -11), P(t - d, 13), 5, { seed: seed + i, rund: 0.4, farben: HOLZ }); }
  for (const v of [-7, 7]) b.strich(glieder(P, v), reihe(EISEN, 0.62), { ao: 0.6, aoR: 5, glanz: 0.9, rund: 2.4 });
}
const glieder = (P: (t: number, v: number) => [number, number], v: number): Gl[] => Array.from({ length: 12 }, (_v, i): Gl => [...P(i / 11, v), 2.7]);
