// Hornbogen des Späher: doppelt geschwungene Wurfarme aus Horn und Holz, Griff mit Leder. Maße (Enden, Sehne, Pfeillänge) wie beim Wurzelbogen des Goblin-Schützen.
import { fbm, glied, hex, klemme, kurve, mix3, type Gl } from '../../core';
import { enden, PFEIL } from '../foes/archerBow';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { BRONZE, LEDER, ROT } from './tones';

const HOLZ = hex('#7d4c2a');
const HOLZ_D = hex('#3a2216');
const HORN = hex('#d8c49a');

export function bogen(b: Fellblatt, A: Abb, zug: number, w: number): void {
  const z = zug / 290, [[tx, to], [, tu]] = enden(zug), m = A(0, 0), f = (x: number, y: number) => mix3(HOLZ, HOLZ_D, klemme(fbm((x - m[0]) / 15 + 40, (y - m[1]) / 60 + 40, 3, 13) * 1.6 - 0.45));
  const arm = (t: number): Gl[] => [[0, 0, 20], [16 - 4 * z, t * 0.2, 21], [34 - 14 * z, t * 0.42, 20], [14 - 34 * z, t * 0.66, 17], [tx * 0.7, t * 0.87, 13], [tx, t, 9]];
  for (const t of [to, tu]) {
    b.form(glied(G(arm(t), A)), { f, rund: 14, lk: 0.95, ao: 0.4, win: ((90 + w) * Math.PI) / 180, glanz: 0.2 });
    // Hornbelag auf der Innenseite
    b.haar(G([[2, t * 0.12, 5], [20 - 14 * z, t * 0.42, 7], [0 - 34 * z, t * 0.66, 6], [tx * 0.8, t * 0.87, 3]], A), HORN, hex('#a88c5c'), { lk: 0.95, glanz: 0.2 });
    // Zurückgebogene Spitze
    const s = Math.sign(t);
    b.haar(G([[tx + 6, t - 12 * s, 9], [tx + 2, t + 14 * s, 8], [tx + 34, t + 42 * s, 3]], A), HORN, HORN, { lk: 0.95 });
    b.strich(G([[14 - 16 * z, t * 0.5, 6], [50 - 16 * z, t * 0.5, 6]], A), BRONZE, { lk: 0.95, ao: 0.3, aoR: 5, nur: true });
  }
  for (let i = 0; i < 5; i++) b.strich(G([[-22, -34 + i * 16, 7], [0, -30 + i * 16, 8], [22, -34 + i * 16, 7]], A), i === 2 ? ROT : LEDER, { lk: 0.95, ao: 0.3, aoR: 5 });
}

/** Pfeil von der Kerbe entlang der x-Achse von A, die Spitze trägt das Feuer der Schattenbrut. */
export function pfeil(b: Fellblatt, A: Abb): void {
  b.strich(G([[6, 0, 8], [200, 0, 8], [PFEIL - 30, 0, 7]], A), hex('#b8966a'), { ao: 0.3, aoR: 6 });
  for (const s of [-1, 1]) b.form(kurve(F([[14, 0, 1], [2, s * 26, 1], [66, s * 20], [96, 0, 1]], A)), { f: s < 0 ? hex('#e0d3b8') : ROT, rund: 6, ao: 0.2 });
  b.form(kurve(F([[PFEIL - 44, 0, 1], [PFEIL - 58, -22, 1], [PFEIL - 8, -10], [PFEIL + 26, 0, 1], [PFEIL - 8, 10], [PFEIL - 58, 22, 1]], A)), { f: hex('#d85ac0'), rund: 7, glanz: 0.5, ao: 0.2 });
}
