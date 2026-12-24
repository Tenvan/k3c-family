// Vernietete Rüstplatten: kalter Stahl mit Rost und Ruß, Bronzesaum, helle Kante. Alles in den Achsen des Teils, auf dem die Platte sitzt.
import { fbm, glatt, glied, hex, klemme, kurve, mix3, type Gl, type Pt, type RGB } from '../../core';
import { F, G, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import type { Glutblatt, Teil } from './bossSheet';

const STAHL = hex('#8793a6');
const STAHL_H = hex('#cad4e0');
const STAHL_D = hex('#454d5c');
const ROST = hex('#8a5234');
const RUSS = hex('#1d1b21');
export const BRONZE = hex('#a87c44');
const BRONZE_D = hex('#573a24');

/** Stahl: gewalzte Streifen, Rostfahnen, Ruß; `hell` verschiebt den Grundton. */
export const stahl = (T: Teil, seed: number, hell = 0): Farbe => (X, Y) => {
  const [x, y] = T.her(X, Y), n = fbm(x / 95 + 40, y / 70 + 40, 3, seed) - 0.5 + hell * 0.3, k = fbm(x / 9 + 40, y / 60 + 40, 2, seed + 2) - 0.5, r = glatt(0.54, 0.76, fbm(x / 70 + 20, y / 120 + 20, 3, seed + 5)) * 0.45, s = glatt(0.55, 0.78, fbm(x / 130 + 9, y / 130 + 9, 2, seed + 9)) * 0.3;
  const f = mix3(mix3(n > 0 ? mix3(STAHL, STAHL_H, klemme(n * 2)) : mix3(STAHL, STAHL_D, klemme(-n * 2.4)), ROST, r), RUSS, s), g = (1 + k * 0.4) * (1 + hell * 0.4);
  return [f[0] * g, f[1] * g, f[2] * g];
};
export const bronze = (T: Teil, seed: number): Farbe => (X, Y) => {
  const [x, y] = T.her(X, Y);
  return mix3(BRONZE, BRONZE_D, klemme(fbm(x / 60 + 40, y / 60 + 40, 3, seed) * 2.2 - 0.75));
};

/** Nietkopf mit eigenem Schatten und Glanz. */
export function niete(b: Glutblatt, T: Teil, [x, y]: P2, r = 19, lk = 1): void {
  const p = T.hin(x, y), l = b.letzte;
  b.form(glied([[p[0] - 0.5, p[1], r], [p[0] + 0.5, p[1], r]], 1), { f: STAHL_H, rund: r * 0.8, lk, ao: 0.75, aoR: 9, glanz: 0.9 });
  b.letzte = l;
}

/** Platte: Umriss, Bronzesaum entlang `saum`, Niete, Neigung der ganzen Fläche, Grundton, `kante` = Kraft der hellen Oberkante (große Platten 1, Kleinteile 0). */
export interface Plattenart { seed: number; lk?: number; saum?: P2[]; niet?: P2[]; rund?: number; win?: number; neig?: P2; hell?: number; heiss?: number; dick?: number; kante?: number }
export function platte(b: Glutblatt, T: Teil, p: Pt[], o: Plattenart): void {
  const lk = o.lk ?? 1, w = (T.w * Math.PI) / 180 + (o.win ?? 0.1);
  b.form(kurve(F(p, T.hin)), { f: stahl(T, o.seed, o.hell ?? 0), rund: o.rund ?? 42, lk, ao: 0.85, aoR: 26, daempf: 0.55, glanz: 0.5, win: w, saum: o.heiss ?? 0 });
  if (o.neig) b.neige(...o.neig, 0.34);
  b.kantig(15, STAHL_H, o.kante ?? 0.9);
  if (o.saum) {
    const d = o.dick ?? 15, zug = (dy: number, r: number): Gl[] => (o.saum ?? []).map(([x, y]) => [x, y + dy, r]);
    b.form(glied(G(zug(0, d), T.hin), 6), { f: bronze(T, o.seed + 3), rund: d * 0.8, lk, ao: 0.7, aoR: 14, glanz: 0.85, win: w, saum: o.heiss ?? 0 });
    b.form(glied(G(zug(-d * 0.55, d * 0.3), T.hin), 6), { f: hex('#e2c592'), rund: 4, lk, ao: 0, glanz: 1, win: w, a: 0.75 });
  }
  for (const q of o.niet ?? []) niete(b, T, q, 31, lk);
}

/** Spitzer Dorn auf einer Platte: Fuß bei (x, y), Höhe h, Neigung n zur Seite. */
export function dorn(b: Glutblatt, T: Teil, [x, y]: P2, h: number, n: number, seed: number, lk: number): void {
  b.form(kurve(F([[x - 54, y + 40, 1], [x - 26, y - h * 0.4], [x + n, y - h, 1], [x + 36, y - h * 0.35], [x + 58, y + 34, 1]], T.hin)), { f: stahl(T, seed, 0.4), rund: 26, lk, ao: 0.6, aoR: 14, glanz: 0.75, win: 1.5 });
}

export const SCHWARZ: RGB = hex('#120d10');
