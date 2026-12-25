// Laub und Moos im Geschirr des Hirschs: einzelne Blätter, Ranken mit Beeren, Moospolster und Bartflechten; alles schwingt mit dem Gang.
import { hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { um, type Abb, type P2 } from '../king/chain';
import { GOLD } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { pendel } from '../mounts-worlds/stallionTack';

export const LAUB: RGB[] = [hex('#6f8f34'), hex('#8fae42'), hex('#4d7030'), hex('#c98b2c'), hex('#b4562a'), hex('#a3b04a')];
export const MOOS = hex('#5f7d2e');
export const MOOS_H = hex('#a9bd55');
export const MOOS_D = hex('#2f4420');
const BEERE = hex('#c8262c');

/** Umriss eines Eichenblatts, Länge 1 in x. */
const EICHE: Pt[] = [
  [0, 0, 1], [0.16, -0.1], [0.24, -0.26], [0.36, -0.16], [0.46, -0.34], [0.6, -0.2], [0.72, -0.3], [0.84, -0.12], [1, 0], [0.84, 0.12], [0.72, 0.3], [0.6, 0.2], [0.46, 0.34], [0.36, 0.16], [0.24, 0.26], [0.16, 0.1],
];
/** Spitzes Blatt (Buche, Efeu). */
const BUCHE: Pt[] = [[0, 0, 1], [0.2, -0.2], [0.5, -0.27], [0.8, -0.14], [1, 0, 1], [0.8, 0.14], [0.5, 0.27], [0.2, 0.2]];

/** Ein Blatt am Stiel `p`, Winkel `w` (0 = nach rechts, + = nach unten), Länge `l`. */
export function blatt(b: Figurenblatt, [x, y]: P2, w: number, l: number, f: RGB, eiche = true): void {
  const c = Math.cos(w) * l, s = Math.sin(w) * l, an = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.form(kurve((eiche ? EICHE : BUCHE).map(([u, v, e]): Pt => [...an(u, v), e]), true, 4), { f, rund: l * 0.2, ao: 0.4, aoR: 6, win: w + 0.5 });
  b.strich([[...an(0.02, 0), 1.6], [...an(0.88, 0), 0.6]], mix3(f, hex('#f2e6a0'), 0.45));
}

/** Kleiner Beerenstand. */
export function beeren(b: Figurenblatt, [x, y]: P2, r: number): void {
  for (const [u, v] of [[-1, 0.2], [0.9, 0], [0, 1.2]]) b.strich([[x + u * r, y + v * r, r], [x + u * r + 0.6, y + v * r, r]], BEERE, { glanz: 1, ao: 0.3, aoR: 4 });
}

/** Punkt auf einem Linienzug, t = 0..1. */
export const auf = (z: P2[], t: number): P2 => {
  const g = klemme(t) * (z.length - 1), i = Math.min(z.length - 2, Math.floor(g)), f = g - i;
  return [mix(z[i][0], z[i + 1][0], f), mix(z[i][1], z[i + 1][1], f)];
};

interface Rankenart { n: number; l: number; seed: number; beeren: number }
/** Ranke aus Efeu und Eichenlaub auf einer Linie der Ruhelage; die Blätter hängen und schwingen. */
export function ranke(b: Figurenblatt, h: Haltung, m: Abb, z: P2[], o: Rankenart): void {
  const r = zufall(o.seed), holz: Gl[] = z.map(([x, y]) => [x, y, 5]);
  b.zug(holz, m, hex('#4b3a22')).zug(holz.map(([x, y]) => [x, y - 3, 1.6]), m, MOOS_H);
  for (let i = 0; i < o.n; i++) {
    const t = (i + 0.5) / o.n, [x, y] = auf(z, t), hoch = i % 3 === 2, w = (hoch ? -0.7 : 1.5) + (r() - 0.5) * 1.3 + pendel(h, x) * 0.012, f = LAUB[Math.floor(r() * LAUB.length)];
    blatt(b, m(x, y + (hoch ? -2 : 3)), w, o.l * (0.75 + 0.5 * r()), mix3(f, MOOS_D, 0.25 * r()), i % 2 === 0);
  }
  for (let i = 0; i < o.beeren; i++) {
    const [x, y] = auf(z, (i + 0.5) / o.beeren);
    beeren(b, m(x + 4, y + 8), 5.5);
  }
}

/** Moospolster: kurze Büschel dicht an dicht entlang einer Linie. */
export function moos(b: Figurenblatt, m: Abb, z: P2[], n: number, dick: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const t = i / n, [x, y] = auf(z, (t * 7.13) % 1), w = r() * 6.283, q = r() * dick, l = 7 + 8 * r(), u = x + Math.cos(w) * q, v = y + Math.sin(w) * q * 0.7;
    b.zug([[u, v, 4.5], [u + (r() - 0.5) * 9, v + l * 0.4, 4], [u + (r() - 0.5) * 14, v + l, 0.8]], m, mix3(mix3(MOOS_D, MOOS, klemme(t * 1.8)), MOOS_H, r() * klemme(t * 1.6 - 0.4)));
  }
}

/** Bartflechte: Büschel feiner Fäden, die von `p` hängen und nachschwingen (Punkte in der Haltung). */
export function flechte(b: Figurenblatt, [x, y]: P2, l: number, schwung: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < 9; i++) {
    const v = (i - 4) * 3.4 + (r() - 0.5) * 3, q = l * (0.35 + 0.75 * r());
    b.strich([[x + v * 0.9, y - 2, 2], [x + v - schwung * 0.4, y + q * 0.5, 1.7], [x + v * 1.1 - schwung, y + q, 0.4]], mix3(hex('#7f8a5a'), hex('#d3d6ac'), r()));
  }
}

/** Goldene Eichel am Riemen. */
export function eichel(b: Figurenblatt, p: P2, l: number, w: number): void {
  const an = (u: number, v: number): P2 => um(u, v, [0, 0], p, w);
  b.strich([[...an(0, -4), 1.8], [...an(0, 5), 1.8]], hex('#4b3a22'));
  b.form(kurve(([[-0.36, 0.3], [0.36, 0.3], [0.4, 0.62], [0, 1.12, 1], [-0.4, 0.62]] as Pt[]).map(([u, v, e]): Pt => [...an(u * l, v * l), e])), { f: GOLD, rund: l * 0.3, glanz: 1, ao: 0.4, aoR: 6 });
  b.strich([[...an(-l * 0.32, l * 0.26), l * 0.17], [...an(l * 0.32, l * 0.26), l * 0.17]], hex('#7d5a2a'), { ao: 0.2, aoR: 4 });
}
