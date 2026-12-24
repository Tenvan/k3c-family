// Wurzelbogen des Goblin-Schützen und sein Pfeil mit glühender Spitze. Bogen im eigenen Kreuz: Griff im Ursprung, Sehne links.
import { fbm, glied, hex, klemme, kurve, mix3, type Gl } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, type Abb, type P2 } from './rig';
import { HOLZ, HOLZ_D, LEDER } from './tones';

/** Ruhelage der Sehne und Länge des Pfeils ab Kerbe. */
export const SEHNE = -104;
export const PFEIL = 452;
const HORNHELL = hex('#c0a888');

/** Enden der Wurfarme im Bogenkreuz; der Zug biegt sie zurück. */
export function enden(zug: number): [P2, P2] {
  const z = zug / 290, x = SEHNE - 74 * z;
  return [[x, -492 + 58 * z], [x, 448 - 58 * z]];
}

export function bogen(b: Fellblatt, A: Abb, zug: number, w: number): void {
  const z = zug / 290, [[tx, to], [, tu]] = enden(zug), m = A(0, 0), f = (x: number, y: number) => mix3(hex('#a88260'), HOLZ_D, klemme(fbm((x - m[0]) / 15 + 40, (y - m[1]) / 60 + 40, 3, 13) * 1.8 - 0.5));
  const W: Gl[] = [[tx, to, 8], [tx * 0.62 - 6, to * 0.86, 13], [-6 - 20 * z, to * 0.66, 19], [20 - 6 * z, to * 0.42, 23], [4, to * 0.2, 25], [0, 0, 22], [6, tu * 0.22, 24], [22 - 6 * z, tu * 0.45, 22], [-8 - 20 * z, tu * 0.7, 17], [tx * 0.66 - 4, tu * 0.88, 12], [tx, tu, 8]];
  // Abstehende Würzelchen
  for (const [t, dx, dy, l] of [[2, 34, -40, 10], [3, 46, 20, 11], [7, 42, 34, 11], [8, 30, 42, 9], [1, 26, -34, 8], [9, 22, 36, 8]]) {
    const [x, y] = W[t];
    b.haar(G([[x, y, l], [x + dx * 0.6, y + dy * 0.5, l * 0.6], [x + dx * 0.9, y + dy * 1.3, 0.8]], A), HOLZ, HOLZ, { lk: 0.95 });
  }
  b.form(glied(G(W, A)), { f, rund: 14, lk: 0.95, ao: 0.4, win: ((90 + w) * Math.PI) / 180 });
  for (const [x, y, d] of [[12, to * 0.52, 16], [8, tu * 0.34, 16], [-2, to * 0.76, 11]]) b.form(glied(G([[x, y - 8, d], [x + 3, y + 8, d * 0.9]], A)), { f, rund: 11, lk: 0.95, ao: 0.4, aoR: 8 });
  for (const s of [-1, 1]) {
    const y = s < 0 ? to : tu;
    b.haar(G([[tx + 4, y - 8 * s, 8], [tx - 8, y + 25 * s, 7], [tx + 15, y + 50 * s, 1]], A), HORNHELL, HORNHELL, { lk: 0.95 });
  }
  for (let i = 0; i < 5; i++) b.strich(G([[-23, -34 + i * 16, 6], [0, -30 + i * 16, 7], [23, -34 + i * 16, 6]], A), LEDER, { lk: 0.95, ao: 0.3, aoR: 5 });
}

/** Pfeil von der Kerbe entlang der x-Achse von A. */
export function pfeil(b: Fellblatt, A: Abb): void {
  b.strich(G([[6, 0, 8], [200, 0, 8], [PFEIL - 30, 0, 7]], A), hex('#a8886c'), { ao: 0.3, aoR: 6 });
  for (const s of [-1, 1]) b.form(kurve(F([[14, 0, 1], [2, s * 26, 1], [66, s * 20], [96, 0, 1]], A)), { f: s < 0 ? hex('#7a5084') : hex('#463050'), rund: 6, ao: 0.2 });
  b.form(kurve(F([[PFEIL - 44, 0, 1], [PFEIL - 58, -22, 1], [PFEIL - 8, -10], [PFEIL + 26, 0, 1], [PFEIL - 8, 10], [PFEIL - 58, 22, 1]], A)), { f: hex('#d85ac0'), rund: 7, glanz: 0.5, ao: 0.2 });
}
